import { describe, it, expect, vi, beforeEach } from 'vitest'
import { get } from 'svelte/store'

// Count compiles without changing what compilePhrase does
vi.mock('../src/lib/phrase/compiler', async importOriginal => {
  const actual = await importOriginal<typeof import('../src/lib/phrase/compiler')>()
  return { ...actual, compilePhrase: vi.fn(actual.compilePhrase) }
})

import { generatePattern, resolvePatternSteps } from '../src/lib/midi-engine'
import { compilePhrase } from '../src/lib/phrase/compiler'
import { phraseFromShortForm, PHRASE_PRESETS } from '../src/lib/phrase'
import { MIDI_MAP_PRESETS } from '../src/lib/constants/midi-maps'
import { TIME_SIGNATURES } from '../src/lib/constants/time-signatures'
import { configuratorStore, loadPhrase, resetConfigurator } from '../src/lib/stores/configurator'
import { libraryStore, addCustomPhrase } from '../src/lib/stores/library'
import { previewEventsAt, previewLength } from '../src/lib/audio/scheduler'
import type { ConfiguratorState, Lane, Phrase, VelocityMode } from '../src/lib/types'

// RS Monarch: snare (26) and ghost (30) are different notes
const map = MIDI_MAP_PRESETS[1].map
const kickLane: Lane = { id: 'kick', kind: 'kick', follow: 'phrase', muted: false }
const snareLane: Lane = { id: 'snare', kind: 'snare', follow: 'phrase', muted: false }

function kickPhrase(text: string): Phrase {
  return { ...phraseFromShortForm(text), lanes: [kickLane] }
}

function makeConfig(phrase: Phrase, overrides: Partial<ConfiguratorState> = {}): ConfiguratorState {
  return {
    pattern: { name: phrase.name, category: 'PHRASE', steps: [], phrase, suppressPowerHand: true },
    midiMap: { presetName: MIDI_MAP_PRESETS[1].name, map: { ...map } },
    timeSignature: TIME_SIGNATURES[0],
    bpm: 120,
    loopLength: 4,
    powerHand: { instrument: 'HH_CLOSED_TIP', subdivision: '8th Notes', velocity: 90, varianceAmount: 0 },
    overlay: { kick: '', snare: '' },
    dynamics: { humanize: 0, pushPull: 0, velocityMode: 1, leftFootStrength: 100 },
    fill: { enabled: false, velocity: 115, toms: ['TOM_1', 'TOM_2'], direction: 'alternating', length: 4, crash: null },
    ...overrides,
  }
}

const KICK = map.KICK_R  // both feet share a note on this map
const HAT = map.HH_CLOSED_TIP

describe('generatePattern with a phrase', () => {
  it('G: places each kick on its global step and emits no power hand when suppressed', () => {
    const notes = generatePattern(makeConfig(kickPhrase('3+3+3+3+3')))
    const kicks = notes.filter(n => n.pitch === KICK).map(n => n.startBeat)
    expect(kicks).toEqual(Array.from({ length: 22 }, (_, i) => i * 3 * 0.25))
    // bar 2 (beats 4 to 8): local steps 2, 5, 8, 11, 14
    expect(kicks.filter(b => b >= 4 && b < 8)).toEqual([2, 5, 8, 11, 14].map(s => 4 + s * 0.25))
    expect(notes.filter(n => n.pitch === HAT)).toEqual([])
  })

  it('layers the power hand when it is not suppressed, skipping steps a phrase cymbal already plays', () => {
    const phrase = kickPhrase('3+3+3+3+3')
    phrase.lanes = [kickLane, { id: 'cym1', kind: 'cymbal', follow: 'bar', piece: 'CHINA_R', barNotation: 'X---------------', muted: false }]
    const config = makeConfig(phrase, { loopLength: 2 })
    config.pattern.suppressPowerHand = false
    const hats = generatePattern(config).filter(n => n.pitch === HAT).map(n => n.startBeat * 4)
    expect(hats).toEqual([2, 4, 6, 8, 10, 12, 14, 18, 20, 22, 24, 26, 28, 30])
  })

  it('the phrase wins over notation strings and steps', () => {
    const config = makeConfig(kickPhrase('3+3+5+5'), { loopLength: 1 })
    config.pattern.kickNotation = 'K---K---K---K---'
    config.pattern.snareNotation = '----S-------S---'
    const kicks = generatePattern(config).filter(n => n.pitch === KICK).map(n => n.startBeat * 4)
    expect(kicks).toEqual([0, 3, 6, 11])
  })

  it('H: with fills on, the final bar fill zone holds only fill events', () => {
    const phrase = kickPhrase('1')  // a kick on every step
    const config = makeConfig(phrase, {
      loopLength: 2,
      fill: { enabled: true, velocity: 115, toms: ['TOM_1', 'TOM_2'], direction: 'alternating', length: 4, crash: null },
    })
    const notes = generatePattern(config)
    const zone = notes.filter(n => n.startBeat >= 7 && n.startBeat < 8)
    expect(zone.map(n => n.pitch)).toEqual([map.TOM_1, map.TOM_2, map.TOM_1, map.TOM_2])
    expect(notes.filter(n => n.pitch === KICK)).toHaveLength(28)
  })

  it('W: phrase ghosts export at 45 to 55 at full humanize in every velocity mode', () => {
    const phrase = kickPhrase('3+3+5+5')
    phrase.lanes = [kickLane, snareLane]
    phrase.blocks.B.templates = { snare: 'g-g-S' }
    phrase.blocks.A.modifiers = [{ kind: 'ghostFill', probability: 100 }]
    for (const velocityMode of [0, 1, 2] as VelocityMode[]) {
      const config = makeConfig(phrase, {
        dynamics: { humanize: 100, pushPull: 0, velocityMode, leftFootStrength: 100 },
      })
      const ghosts = generatePattern(config).filter(n => n.pitch === map.SNARE_GHOST)
      expect(ghosts).toHaveLength(4 * (3 + 3 + 2 + 2))
      for (const g of ghosts) {
        expect(g.velocity).toBeGreaterThanOrEqual(45)
        expect(g.velocity).toBeLessThanOrEqual(55)
      }
    }
  })

  it('X: resolvePatternSteps compiles once per phrase, time signature and loop length', () => {
    const spy = vi.mocked(compilePhrase)
    const config = makeConfig(kickPhrase('5+5+5+5+3'))
    spy.mockClear()

    const first = resolvePatternSteps(config)
    const second = resolvePatternSteps(config)
    expect(spy).toHaveBeenCalledTimes(1)
    expect(second.steps).toBe(first.steps)
    expect(first.spanSteps).toBe(64)

    resolvePatternSteps({ ...config, loopLength: 2 })
    expect(spy).toHaveBeenCalledTimes(2)
    resolvePatternSteps({ ...config, loopLength: 2, pattern: { ...config.pattern, phrase: structuredClone(config.pattern.phrase) } })
    expect(spy).toHaveBeenCalledTimes(3)
  })

  it('a groove without a phrase resolves to its own steps with no span', () => {
    resetConfigurator()
    const config = get(configuratorStore)
    expect(resolvePatternSteps(config)).toEqual({ steps: config.pattern.steps, spanSteps: null })
  })
})

describe('preview', () => {
  it('loops one bar for a normal groove and the whole span for a phrase', () => {
    resetConfigurator()
    expect(previewLength(get(configuratorStore))).toBe(16)

    const config = makeConfig(kickPhrase('3+3+3+3+3'))
    expect(previewLength(config)).toBe(64)
    // step 18 is bar 2, local step 2: only a phrase running across the bar line puts a kick there
    expect(previewEventsAt(config, 18).map(e => e.piece)).toEqual(['KICK_R'])
    expect(previewEventsAt(config, 16)).toEqual([])
  })
})

describe('phrase stores', () => {
  beforeEach(() => resetConfigurator())

  it('loadPhrase sets a PHRASE groove with bar 1 in steps and clears the overlays', () => {
    configuratorStore.update(s => ({ ...s, overlay: { kick: 'K---', snare: '' } }))
    const preset = PHRASE_PRESETS[4]  // 3+3+3+3+3, runs the loop
    loadPhrase(preset)
    const { pattern, overlay } = get(configuratorStore)

    expect(pattern.name).toBe('3+3+3+3+3')
    expect(pattern.category).toBe('PHRASE')
    expect(pattern.kickNotation).toBeUndefined()
    expect(pattern.snareNotation).toBeUndefined()
    expect(pattern.phrase).toEqual(preset)
    expect(pattern.phrase).not.toBe(preset)
    expect(pattern.steps.length).toBeGreaterThan(0)
    expect(pattern.steps.every(e => e.step < 16)).toBe(true)
    expect(pattern.suppressPowerHand).toBe(true)
    expect(overlay).toEqual({ kick: '', snare: '' })
  })

  it('loadPhrase leaves the power hand on when no cymbal lane has hits', () => {
    loadPhrase(kickPhrase('3+3+5+5'))
    expect(get(configuratorStore).pattern.suppressPowerHand).toBe(false)
  })

  it('a loaded phrase exports across bar lines', () => {
    loadPhrase(PHRASE_PRESETS[4])
    const config: ConfiguratorState = {
      ...get(configuratorStore),
      dynamics: { humanize: 0, pushPull: 0, velocityMode: 1, leftFootStrength: 100 },
      fill: { enabled: false, velocity: 115, toms: [], direction: 'alternating', length: 4, crash: null },
    }
    const kickNotes = new Set([config.midiMap.map.KICK_R, config.midiMap.map.KICK_L])
    const kicks = generatePattern(config).filter(n => kickNotes.has(n.pitch)).map(n => n.startBeat * 4)
    expect(kicks).toEqual(Array.from({ length: 22 }, (_, i) => i * 3))
  })

  it('addCustomPhrase saves the phrase as a custom groove', () => {
    const before = get(libraryStore).custom.length
    addCustomPhrase(PHRASE_PRESETS[0])
    const saved = get(libraryStore).custom[before]
    expect(saved).toMatchObject({ name: '3+3+5+5', category: 'PHRASE' })
    expect(saved.phrase).toEqual(PHRASE_PRESETS[0])
  })
})
