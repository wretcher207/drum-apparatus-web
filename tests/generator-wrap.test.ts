import { describe, it, expect } from 'vitest'
import { generatePattern } from '../src/lib/midi-engine'
import { MIDI_MAP_PRESETS } from '../src/lib/constants/midi-maps'
import { TIME_SIGNATURES } from '../src/lib/constants/time-signatures'
import type { ConfiguratorState, Groove, KitPiece } from '../src/lib/types'

const map = MIDI_MAP_PRESETS[0].map

// Humanize 0, fill off, power hand off (no subdivision by that name)
function makeConfig(pattern: Partial<Groove>): ConfiguratorState {
  return {
    pattern: { name: 'Wrap Test', category: 'TEST', steps: [], ...pattern },
    midiMap: { presetName: MIDI_MAP_PRESETS[0].name, map: { ...map } },
    timeSignature: TIME_SIGNATURES[0],
    bpm: 120,
    loopLength: 1,
    powerHand: { instrument: 'HH_CLOSED_TIP', subdivision: 'off', velocity: 90, varianceAmount: 0 },
    overlay: { kick: '', snare: '' },
    dynamics: { humanize: 0, pushPull: 0, velocityMode: 1, leftFootStrength: 100 },
    fill: { enabled: false, velocity: 115, toms: [], direction: 'alternating', length: 4, crash: null },
  }
}

// Steps (16ths) where any of the given pieces sound
function stepsOf(config: ConfiguratorState, ...pieces: KitPiece[]): number[] {
  const pitches = new Set(pieces.map(p => map[p]))
  return generatePattern(config)
    .filter(n => pitches.has(n.pitch))
    .map(n => n.startBeat * 4)
    .sort((a, b) => a - b)
}

describe('generatePattern bar wrap', () => {
  it('does not restart a groove after its last hit', () => {
    const config = makeConfig({ kickNotation: 'K---K---K---K---', snareNotation: '----S-------S---' })
    expect(stepsOf(config, 'KICK_R', 'KICK_L')).toEqual([0, 4, 8, 12])
    expect(stepsOf(config, 'SNARE')).toEqual([4, 12])
  })

  it('adds no kick or hat on step 15 when hats end on step 14', () => {
    const config = makeConfig({
      kickNotation: 'K---K---K---K---',
      snareNotation: '----S-------S---',
      cymbalNotation: 'X-X-X-X-X-X-X-X-',
      cymbalPiece: 'HH_CLOSED_TIP',
    })
    expect(stepsOf(config, 'KICK_R', 'KICK_L')).toEqual([0, 4, 8, 12])
    expect(stepsOf(config, 'HH_CLOSED_TIP')).toEqual([0, 2, 4, 6, 8, 10, 12, 14])
  })

  it('plays a sparse groove once per bar', () => {
    const config = makeConfig({ kickNotation: 'K---------------', snareNotation: '----S-----------' })
    expect(stepsOf(config, 'KICK_R', 'KICK_L')).toEqual([0])
    expect(stepsOf(config, 'SNARE')).toEqual([4])
  })

  it('still wraps a 14-step groove at 14 inside a 16-step bar', () => {
    const config = makeConfig({ kickNotation: 'K-------------', snareNotation: '--------------' })
    expect(stepsOf(config, 'KICK_R', 'KICK_L')).toEqual([0, 14])
  })

  it('plays a grid-edited groove (steps only) once per bar', () => {
    const config = makeConfig({
      steps: [
        { step: 0, piece: 'KICK_R', velocity: 127, articulation: 'hard' },
        { step: 4, piece: 'SNARE', velocity: 127, articulation: 'hard' },
      ],
    })
    expect(stepsOf(config, 'KICK_R')).toEqual([0])
    expect(stepsOf(config, 'SNARE')).toEqual([4])
  })
})
