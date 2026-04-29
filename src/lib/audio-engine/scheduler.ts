import * as Tone from 'tone'
import type { ConfiguratorState } from '../types'
import { resolveEvents } from '../midi-engine'
import { triggerPiece } from './sampler'

let loopId: number | null = null

export function scheduleLoop(state: ConfiguratorState): void {
  cancelLoop()

  const stepsInBar = state.timeSignature.steps
  const loopBeats = stepsInBar * 0.25 * state.loopLength
  const bpm = state.bpm
  const loopSeconds = loopBeats * (60 / bpm)

  Tone.getTransport().bpm.value = bpm

  // Re-resolve events at every loop start so stochastic elements (fill randomness,
  // power-hand variance) reroll for a "live drummer" feel.
  loopId = Tone.getTransport().scheduleRepeat((time) => {
    const secsPerBeat = 60 / Tone.getTransport().bpm.value
    const events = resolveEvents(state)
    for (const ev of events) {
      triggerPiece(ev.piece, ev.velocity, time + ev.startBeat * secsPerBeat)
    }
  }, loopSeconds, 0)
}

export function cancelLoop(): void {
  if (loopId !== null) {
    Tone.getTransport().clear(loopId)
    loopId = null
  }
}
