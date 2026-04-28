import { writable } from 'svelte/store'

export type ViewMode = 'simple' | 'studio'

const STORAGE_KEY = 'dpda.viewMode'

function readMode(): ViewMode {
  try {
    const v = localStorage.getItem(STORAGE_KEY)
    if (v === 'simple' || v === 'studio') return v
  } catch {}
  return 'simple'
}

export const viewModeStore = writable<ViewMode>(readMode())

viewModeStore.subscribe(v => {
  try { localStorage.setItem(STORAGE_KEY, v) } catch {}
})
