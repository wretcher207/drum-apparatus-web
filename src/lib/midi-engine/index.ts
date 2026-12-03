import type { NoteEvent, Phrase, SessionItem } from '../types'
import { compilePhrase } from '../phrase/compiler'
import { generatePattern } from './generator'
import { encodeMidiFile } from './midi-encoder'

export { generatePattern, resolvePatternSteps } from './generator'
export { encodeMidiFile } from './midi-encoder'
export { parseNotation, stepsToNotation } from './pattern-parser'

export function exportSingle(item: SessionItem): Blob {
  const notes = generatePattern(item.config)
  const bytes = encodeMidiFile(notes, item.config.bpm)
  return new Blob([bytes], { type: 'audio/midi' })
}

export async function exportSession(items: SessionItem[]): Promise<Blob> {
  const { zipSync } = await import('fflate')

  const files: Record<string, Uint8Array> = {}
  items.forEach((item, i) => {
    const num = String(i + 1).padStart(2, '0')
    const safeName = item.label.replace(/[^a-zA-Z0-9_-]/g, '-').toLowerCase()
    const filename = `${num}-${safeName}.mid`
    const notes = generatePattern(item.config)
    files[filename] = encodeMidiFile(notes, item.config.bpm)
  })

  const zipped = zipSync(files)
  return new Blob([zipped], { type: 'application/zip' })
}

export interface RhythmTemplateOptions {
  stepsInBar: number
  loopLength: number
  bpm: number
  pitch?: number            // default 60
  gate?: '16th' | 'next'    // note length: one step, or held up to the next hit
}

const STEP_BEATS = 0.25
const GATE_GAP = 10 / 480   // a held note stops 10 ticks short of the next hit

// One note per hit of one lane, all at one pitch, for bass, guitar or synth tracks
export function rhythmTemplateNotes(phrase: Phrase, laneId: string, opts: RhythmTemplateOptions): NoteEvent[] {
  const { laneSteps, spanSteps } = compilePhrase(phrase, opts.stepsInBar, opts.loopLength)
  const loudest = new Map<number, number>()
  for (const e of laneSteps[laneId] ?? []) loudest.set(e.step, Math.max(loudest.get(e.step) ?? 0, e.velocity))
  const hits = [...loudest.keys()].sort((a, b) => a - b)
  const pitch = Math.max(0, Math.min(127, Math.round(opts.pitch ?? 60)))
  return hits.map((step, i) => ({
    pitch,
    velocity: Math.max(1, Math.min(127, Math.round(loudest.get(step)!))),
    startBeat: step * STEP_BEATS,
    duration: opts.gate === 'next'
      ? ((hits[i + 1] ?? spanSteps) - step) * STEP_BEATS - GATE_GAP
      : STEP_BEATS,
  }))
}

export function exportRhythmTemplate(phrase: Phrase, laneId: string, opts: RhythmTemplateOptions): Uint8Array<ArrayBuffer> {
  return encodeMidiFile(rhythmTemplateNotes(phrase, laneId, opts), opts.bpm, 0)
}
