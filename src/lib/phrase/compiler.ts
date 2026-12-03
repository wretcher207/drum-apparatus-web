import type { Phrase, StepEvent } from '../types'
import { charToHit, renderBlock } from './modifiers'
import { instanceRng } from './rng'

export interface CompiledPhrase {
  steps: StepEvent[]      // global steps 0 .. spanSteps - 1
  spanSteps: number
  blockStarts: number[]   // global step of every block instance, for the UI
  realignBars: number     // readout only
  laneSteps: Record<string, StepEvent[]>  // the same events per Lane.id, for the UI ('' = no lane)
}

// One block instance laid on the loop
export interface BlockSlot {
  start: number          // global step
  played: number         // steps it plays (shorter than the type when cut by a reset or the loop end)
  seqIndex: number       // index into phrase.sequence
  instanceIndex: number  // running count across the loop, seeds the block's randomness
  type: string
}

// Lay blocks end to end across the loop, restarting at every reset boundary.
export function layoutBlocks(phrase: Phrase, stepsInBar: number, loopLength: number): BlockSlot[] {
  const spanSteps = stepsInBar * loopLength
  const resetSteps = phrase.resetEvery === 'loop' ? spanSteps : stepsInBar * phrase.resetEvery
  const valid = phrase.sequence
    .map((instance, seqIndex) => ({ instance, seqIndex }))
    .filter(v => phrase.blocks[v.instance.type]?.length >= 1)
  const slots: BlockSlot[] = []
  if (valid.length === 0 || resetSteps <= 0) return slots
  let pos = 0
  let n = 0
  while (pos < spanSteps) {
    if (pos % resetSteps === 0) n = 0
    const { instance, seqIndex } = valid[n % valid.length]
    const boundary = Math.min(spanSteps, (Math.floor(pos / resetSteps) + 1) * resetSteps)
    const played = Math.min(phrase.blocks[instance.type].length, boundary - pos)
    slots.push({ start: pos, played, seqIndex, instanceIndex: slots.length, type: instance.type })
    pos += played
    n++
  }
  return slots
}

function gcd(a: number, b: number): number {
  return b === 0 ? a : gcd(b, a % b)
}

export function compilePhrase(phrase: Phrase, stepsInBar: number, loopLength: number): CompiledPhrase {
  const spanSteps = stepsInBar * loopLength
  const raw: StepEvent[] = []
  const laneSteps: Record<string, StepEvent[]> = {}
  const add = (laneId: string | null, event: StepEvent) => {
    raw.push(event)
    ;(laneSteps[laneId ?? ''] ??= []).push(event)
  }

  const phraseLanes = phrase.lanes.filter(l => l.follow === 'phrase' && !l.muted)
  const slots = layoutBlocks(phrase, stepsInBar, loopLength)

  // Phrase lanes
  for (const slot of slots) {
    const type = phrase.blocks[slot.type]
    const events = renderBlock({
      lanes: phraseLanes,
      templates: type.templates,
      length: type.length,
      startStep: slot.start,
      typeModifiers: type.modifiers,
      instanceModifiers: phrase.sequence[slot.seqIndex].modifiers ?? [],
      rng: instanceRng(phrase.seed, slot.instanceIndex),
    })
    for (const e of events) {
      // A block cut short by a reset or the end of the span loses its tail
      if (e.offset >= slot.played) continue
      add(e.laneId, { step: slot.start + e.offset, piece: e.piece, velocity: e.velocity, articulation: e.articulation })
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
      if (hit) add(lane.id, { step, ...hit })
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

  const phraseLength = phrase.sequence.reduce((sum, i) => sum + (phrase.blocks[i.type]?.length ?? 0), 0)
  const realignBars = phraseLength > 0 ? phraseLength / gcd(phraseLength, stepsInBar) : 1

  return { steps, spanSteps, blockStarts: slots.map(s => s.start), realignBars, laneSteps }
}
