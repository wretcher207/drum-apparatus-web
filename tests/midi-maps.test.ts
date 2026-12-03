import { describe, it, expect } from 'vitest'
import { MIDI_MAP_PRESETS } from '../src/lib/constants/midi-maps'
import { ALL_KIT_PIECES } from '../src/lib/constants/kit-pieces'

describe('kit maps', () => {
  it('has 28 kit pieces', () => {
    expect(ALL_KIT_PIECES).toHaveLength(28)
  })

  for (const preset of MIDI_MAP_PRESETS) {
    it(`${preset.name} maps every kit piece to a note from 0 to 127`, () => {
      expect(Object.keys(preset.map).sort()).toEqual([...ALL_KIT_PIECES].sort())
      for (const piece of ALL_KIT_PIECES) {
        const note = preset.map[piece]
        expect(Number.isInteger(note), piece).toBe(true)
        expect(note, piece).toBeGreaterThanOrEqual(0)
        expect(note, piece).toBeLessThanOrEqual(127)
      }
    })
  }

  it('includes General MIDI with the standard kick, snare and hat notes', () => {
    const gm = MIDI_MAP_PRESETS.find(p => p.name === 'General MIDI')!
    expect(gm.map).toMatchObject({ KICK_R: 36, KICK_L: 35, SNARE: 38, HH_CLOSED_TIP: 42, HH_OPEN_1: 46, CRASH_L: 49, RIDE_TIP: 51 })
  })
})
