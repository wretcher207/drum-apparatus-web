import { writable } from 'svelte/store'

export interface TransportState {
  playing: boolean
  currentStep: number  // -1 when stopped
  masterVolume: number // 0..100
}

export const transportStore = writable<TransportState>({
  playing: false,
  currentStep: -1,
  masterVolume: 80,
})
