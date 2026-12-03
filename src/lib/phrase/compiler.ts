import type { Phrase, StepEvent } from '../types'
import { charToHit, renderBlock } from './modifiers'
import { instanceRng } from './rng'

export interface CompiledPhrase {
  steps: StepEvent[]      // global steps 0 .. spanSteps - 1
  spanSteps: number
  blockStarts: number[]   // global step of every block instance, for the UI
  realignBars: number     // readout only
}

function gcd(a: number, b: number): number {
  return b === 0 ? a : gcd(b, a % b)
}

export function compilePhrase(phrase: Phrase, stepsInBar: number, loopLength: number): CompiledPhrase {
  const spanSteps = stepsInBar * loopLength
  const resetSteps = phrase.resetEvery === 'loop' ? spanSteps : stepsInBar * phrase.resetEvery
  const raw: StepEvent[] = []
  const blockStarts: number[] = []

  const phraseLanes = phrase.lanes.filter(l => l.follow === 'phrase' && !l.muted)
  const sequence = phrase.sequence.filter(i => phrase.blocks[i.type]?.length >= 1)

  // Phrase lanes: lay blocks end to end, restarting at every reset boundary
  if (sequence.length > 0 && resetSteps > 0) {
    let pos = 0
    let seqIndex = 0
    let instanceIndex = 0
    while (pos < spanSteps) {
      if (pos % resetSteps === 0) seqIndex = 0
      const instance = sequence[seqIndex % sequence.length]
      const type = phrase.blocks[instance.type]
      const boundary = Math.min(spanSteps, (Math.floor(pos / resetSteps) + 1) * resetSteps)
      const playedLength = Math.min(type.length, boundary - pos)

      blockStarts.push(pos)
      const events = renderBlock({
        lanes: phraseLanes,
        templates: type.templates,
        length: type.length,
        startStep: pos,
        typeModifiers: type.modifiers,
        instanceModifiers: instance.modifiers ?? [],
        rng: instanceRng(phrase.seed, instanceIndex),
      })
      for (const e of events) {
        // A block cut short by a reset or the end of the span loses its tail
        if (e.offset >= playedLength) continue
        raw.push({ step: pos + e.offset, piece: e.piece, velocity: e.velocity, articulation: e.articulation })
      }

      pos += playedLength
      seqIndex++
      instanceIndex++
    }
  }

  // Bar lanes: wrap by the notation's own length. One bar or shorter restarts
  // at every bar line; longer (a multi-bar riff) runs over global steps.
  for (const lane of phrase.lanes) {
    if (lane.follow !== 'bar' || lane.muted || !lane.barNotation) continue
    const n = lane.barNotation
    for (let step = 0; step < spanSteps; step++) {
      const index = n.length <= stepsInBar ? (step % stepsInBar) % n.length : step % n.length
      const hit = charToHit(lane.kind, n[index], step, lane.piece)
      if (hit) raw.push({ step, ...hit })
    }
  }

  // One event per piece per step: the higher velocity wins
  const best = new Map<string, StepEvent>()
  for (const e of raw) {
    const velocity = Math.max(1, Math.min(127, Math.round(e.velocity)))
    const key = `${e.step}|${e.piece}`
    const kept = best.get(key)
    if (!kept || velocity > kept.velocity) best.set(key, { ...e, velocity })
  }
  const steps = [...best.values()].sort((a, b) => a.step - b.step || (a.piece < b.piece ? -1 : a.piece > b.piece ? 1 : 0))

  const phraseLength = sequence.reduce((sum, i) => sum + phrase.blocks[i.type].length, 0)
  const realignBars = phraseLength > 0 ? phraseLength / gcd(phraseLength, stepsInBar) : 1

  return { steps, spanSteps, blockStarts, realignBars }
}
