import { writable } from 'svelte/store'

export interface TransportState {
  playing: boolean
  currentStep: number  // step within the bar, -1 when stopped
  currentBar?: number  // bar within the loop, for grooves that run across bars
  masterVolume: number // 0..100
}

export const transportStore = writable<TransportState>({
  playing: false,
  currentStep: -1,
  masterVolume: 80,
})
