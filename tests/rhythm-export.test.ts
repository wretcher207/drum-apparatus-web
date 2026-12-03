import { describe, it, expect } from 'vitest'
import { encodeMidiFile, exportRhythmTemplate, rhythmTemplateNotes } from '../src/lib/midi-engine'
import { PHRASE_PRESETS, compilePhrase } from '../src/lib/phrase'
import type { NoteEvent } from '../src/lib/types'

const phrase = PHRASE_PRESETS[0]  // 3+3+5+5
const opts = { stepsInBar: 16, loopLength: 2, bpm: 120 }

// Status bytes of every note-on and note-off in a file made by encodeMidiFile
function statusBytes(bytes: Uint8Array): number[] {
  const out: number[] = []
  let i = 22 + 7  // header, track header, tempo event
  while (i < bytes.length - 4) {
    while (bytes[i] & 0x80) i++  // delta time
    i++
    out.push(bytes[i])
    i += 3
  }
  return out
}

describe('rhythm template export', () => {
  it('writes one note per hit of the chosen lane at the chosen pitch', () => {
    const hits = compilePhrase(phrase, 16, 2).laneSteps.kick.map(e => e.step)
    const notes = rhythmTemplateNotes(phrase, 'kick', { ...opts, pitch: 40 })
    expect(hits.length).toBeGreaterThan(0)
    expect(notes.map(n => n.startBeat)).toEqual(hits.map(s => s * 0.25))
    expect(notes.every(n => n.pitch === 40)).toBe(true)
  })

  it('defaults to pitch 60 and a 16th-note length', () => {
    const notes = rhythmTemplateNotes(phrase, 'kick', opts)
    expect(notes.every(n => n.pitch === 60 && n.duration === 0.25)).toBe(true)
  })

  it('with gate set to next hit, each note ends before the next one starts', () => {
    const notes = rhythmTemplateNotes(phrase, 'kick', { ...opts, gate: 'next' })
    for (let i = 0; i < notes.length; i++) {
      const end = notes[i].startBeat + notes[i].duration
      const next = notes[i + 1]?.startBeat ?? 8  // 2 bars of 4/4
      expect(end).toBeLessThan(next)
      expect(end).toBeGreaterThan(next - 0.05)
    }
  })

  it('works for a lane that follows the bar', () => {
    const notes = rhythmTemplateNotes(phrase, 'snare', opts)
    expect(notes.map(n => n.startBeat)).toEqual([1, 3, 5, 7])
  })

  it('an unknown lane gives no notes', () => {
    expect(rhythmTemplateNotes(phrase, 'nope', opts)).toEqual([])
  })

  it('the file is on channel 1', () => {
    const status = statusBytes(exportRhythmTemplate(phrase, 'kick', opts))
    expect(status.length).toBeGreaterThan(0)
    expect(status.every(s => s === 0x90 || s === 0x80)).toBe(true)
  })
})

describe('encodeMidiFile channel', () => {
  const notes: NoteEvent[] = [
    { pitch: 36, velocity: 100, startBeat: 0, duration: 0.25 },
    { pitch: 38, velocity: 110, startBeat: 1, duration: 0.25 },
  ]

  it('without a channel it is the same as channel 10', () => {
    expect(encodeMidiFile(notes, 120)).toEqual(encodeMidiFile(notes, 120, 9))
    expect(statusBytes(encodeMidiFile(notes, 120)).every(s => s === 0x99 || s === 0x89)).toBe(true)
  })
})
