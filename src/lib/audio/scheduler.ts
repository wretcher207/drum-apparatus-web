import { get } from 'svelte/store'
import { configuratorStore } from '../stores/configurator'
import { transportStore } from '../stores/transport'
import { ensureRunning, getCtx, trigger } from './engine'
import { resolvePatternSteps } from '../midi-engine/generator'
import type { ConfiguratorState, StepEvent } from '../types'

const LOOKAHEAD_MS = 25
const SCHEDULE_AHEAD_S = 0.1

let timerId: number | null = null
let nextStepTime = 0
let nextStepIndex = 0

function stepDuration(bpm: number, totalSteps: number): number {
  // 1 beat = 4 sixteenth-steps in 4/4. We map proportionally for any step count.
  // Treat the displayed 16-step bar as 1 measure of 4 beats. Other counts: scale to keep BPM honest.
  // (16 steps = 4 beats, so 1 step = 60/bpm/4 seconds. Other step counts: 1 step = 60/bpm/4.)
  return 60 / bpm / 4
}

// How many steps the preview loops over: the whole span for a phrase,
// one bar for everything else.
export function previewLength(config: ConfiguratorState): number {
  return resolvePatternSteps(config).spanSteps ?? config.timeSignature.steps
}

export function previewEventsAt(config: ConfiguratorState, stepIdx: number): StepEvent[] {
  return resolvePatternSteps(config).steps.filter(e => e.step === stepIdx)
}

function scheduleStep(stepIdx: number, atTime: number) {
  const config = get(configuratorStore)
  const events = previewEventsAt(config, stepIdx)
  for (const ev of events) {
    trigger(ev.piece, atTime, ev.velocity)
  }
}

function tick() {
  const ctx = getCtx()
  const config = get(configuratorStore)
  const stepsInBar = config.timeSignature.steps
  const totalSteps = previewLength(config)
  const dur = stepDuration(config.bpm, totalSteps)

  while (nextStepTime < ctx.currentTime + SCHEDULE_AHEAD_S) {
    // The loop can get shorter while playing (loop length or groove change)
    nextStepIndex %= totalSteps
    scheduleStep(nextStepIndex, nextStepTime)
    // schedule UI update for this step
    const stepIdx = nextStepIndex % stepsInBar
    const barIdx = Math.floor(nextStepIndex / stepsInBar)
    const playAt = nextStepTime
    const lead = (playAt - ctx.currentTime) * 1000
    setTimeout(() => transportStore.update(s => ({ ...s, currentStep: stepIdx, currentBar: barIdx })), Math.max(0, lead))
    nextStepIndex = (nextStepIndex + 1) % totalSteps
    nextStepTime += dur
  }

  timerId = window.setTimeout(tick, LOOKAHEAD_MS)
}

export async function startTransport(): Promise<void> {
  await ensureRunning()
  const ctx = getCtx()
  nextStepIndex = 0
  nextStepTime = ctx.currentTime + 0.05
  transportStore.update(s => ({ ...s, playing: true, currentStep: 0, currentBar: 0 }))
  tick()
}

export function stopTransport(): void {
  if (timerId !== null) {
    clearTimeout(timerId)
    timerId = null
  }
  transportStore.update(s => ({ ...s, playing: false, currentStep: -1, currentBar: -1 }))
}
