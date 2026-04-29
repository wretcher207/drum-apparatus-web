import * as Tone from 'tone'
import { writable, get } from 'svelte/store'
import type { ConfiguratorState } from '../types'
import { configuratorStore } from '../stores/configurator'
import { scheduleLoop, cancelLoop } from './scheduler'
import { disposeSampler } from './sampler'

interface TransportState {
  playing: boolean
  ready: boolean
  loading: boolean
}

export const transportStore = writable<TransportState>({
  playing: false,
  ready: false,
  loading: false,
})

let configUnsub: (() => void) | null = null

export async function play(): Promise<void> {
  const state = get(transportStore)
  if (state.playing) return

  transportStore.update(s => ({ ...s, loading: true }))

  await Tone.start()

  scheduleLoop(get(configuratorStore))

  // Reschedule whenever configurator changes so live edits are reflected.
  configUnsub = configuratorStore.subscribe((cfg: ConfiguratorState) => {
    if (get(transportStore).playing) {
      scheduleLoop(cfg)
    }
  })

  Tone.getTransport().start()

  transportStore.set({ playing: true, ready: true, loading: false })
}

export function stop(): void {
  if (!get(transportStore).playing) return
  Tone.getTransport().stop()
  Tone.getTransport().position = 0
  cancelLoop()
  configUnsub?.()
  configUnsub = null
  transportStore.update(s => ({ ...s, playing: false }))
}

export function teardown(): void {
  stop()
  disposeSampler()
  transportStore.set({ playing: false, ready: false, loading: false })
}
