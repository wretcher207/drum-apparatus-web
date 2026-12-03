import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { generatePattern, encodeMidiFile } from '../src/lib/midi-engine'
import { GROOVE_LIBRARY } from '../src/lib/constants/grooves'
import { TIME_SIGNATURES } from '../src/lib/constants/time-signatures'
import { loadGroove, resetConfigurator, getConfigSnapshot } from '../src/lib/stores/configurator'
import type { ConfiguratorState, NoteEvent } from '../src/lib/types'

// Golden baseline for the Counting Blocks work. Every preset must keep
// producing exactly these notes. Do not update this snapshot.

function mulberry32(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6D2B79F5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// Default config (humanize, fill and power hand all on), loop length 2,
// time signature matched to the preset the same way the app does it
function presetConfig(name: string, category: string): ConfiguratorState {
  const preset = GROOVE_LIBRARY.find(c => c.category === category)!.grooves.find(g => g.name === name)!
  resetConfigurator()
  loadGroove(preset.kick, preset.snare, preset.name, category, preset.cymbal, preset.cymbalPiece)
  return { ...getConfigSnapshot(), loopLength: 2 }
}

function format(notes: NoteEvent[]): string[] {
  return notes.map(n => `${n.startBeat.toFixed(6)} p${n.pitch} v${n.velocity} d${n.duration}`)
}

describe('golden baseline', () => {
  beforeEach(() => {
    vi.spyOn(Math, 'random').mockImplementation(mulberry32(1337))
  })
  afterEach(() => {
    vi.restoreAllMocks()
  })

  for (const cat of GROOVE_LIBRARY) {
    for (const groove of cat.grooves) {
      it(`${cat.category} / ${groove.name}`, () => {
        const config = presetConfig(groove.name, cat.category)
        expect(TIME_SIGNATURES).toContainEqual(config.timeSignature)
        expect(format(generatePattern(config))).toMatchSnapshot()
      })
    }
  }

  it('encodeMidiFile bytes for the default groove', () => {
    resetConfigurator()
    const config = { ...getConfigSnapshot(), loopLength: 2 }
    const bytes = encodeMidiFile(generatePattern(config), config.bpm)
    const hex = Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('')
    expect(hex).toMatchSnapshot()
  })
})
