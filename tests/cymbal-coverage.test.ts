import { describe, it, expect } from 'vitest'
import { generatePattern } from '../src/lib/midi-engine/generator'
import { GROOVE_LIBRARY } from '../src/lib/constants/grooves'
import { MIDI_MAP_PRESETS } from '../src/lib/constants/midi-maps'
import { TIME_SIGNATURES } from '../src/lib/constants/time-signatures'
import type { ConfiguratorState, KitPiece } from '../src/lib/types'

const map = MIDI_MAP_PRESETS[0].map
const cymbalPitches = new Set<number>()
for (const k of Object.keys(map) as KitPiece[]) {
  if (k.startsWith('HH_') || k.startsWith('RIDE') || k.startsWith('CRASH')
      || k === 'BIG_CRASH' || k.startsWith('CHINA') || k === 'STACK'
      || k.startsWith('SPLASH') || k === 'BELL') {
    cymbalPitches.add(map[k])
  }
}

describe('every preset groove generates cymbal hits', () => {
  for (const cat of GROOVE_LIBRARY) {
    for (const g of cat.grooves) {
      if (g.name === 'The Silence Drop') continue
      it(`${cat.category} / ${g.name}`, () => {
        const stepsCount = g.kick.length
        const tsObj = TIME_SIGNATURES.find(t => t.steps === stepsCount) || TIME_SIGNATURES[0]
        const config: ConfiguratorState = {
          pattern: { name: g.name, category: cat.category, steps: [], kickNotation: g.kick, snareNotation: g.snare, cymbalNotation: g.cymbal, cymbalPiece: g.cymbalPiece },
          midiMap: { presetName: MIDI_MAP_PRESETS[0].name, map: { ...map } },
          timeSignature: tsObj,
          bpm: 120,
          loopLength: 1,
          powerHand: { instrument: 'HH_OPEN_1', subdivision: '8th Notes', velocity: 90, varianceAmount: 0 },
          overlay: { kick: '', snare: '' },
          dynamics: { humanize: 0, pushPull: 0, velocityMode: 1, leftFootStrength: 92 },
          fill: { enabled: false, velocity: 115, toms: ['TOM_1','TOM_2'], direction: 'alternating', length: 4, crash: 'CRASH_R' },
        }
        const notes = generatePattern(config)
        const cymHits = notes.filter(n => cymbalPitches.has(n.pitch)).length
        expect(cymHits).toBeGreaterThan(0)
      })
    }
  }
})
