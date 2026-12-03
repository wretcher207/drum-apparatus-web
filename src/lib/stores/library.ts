import { writable } from 'svelte/store'
import { GROOVE_LIBRARY } from '../constants/grooves'
import type { Groove, Phrase } from '../types'
import { parseNotation, parseCymbalNotation } from '../midi-engine/pattern-parser'

interface LibraryState {
  presets: { category: string; grooves: Groove[] }[]
  custom: Groove[]
}

function buildPresets(): LibraryState['presets'] {
  return GROOVE_LIBRARY.map(cat => ({
    category: cat.category,
    grooves: cat.grooves.map(g => {
      const baseSteps = parseNotation(g.kick, g.snare)
      const cymbalSteps = (g.cymbal && g.cymbalPiece)
        ? parseCymbalNotation(g.cymbal, g.cymbalPiece)
        : []
      return {
        name: g.name,
        category: cat.category,
        steps: [...baseSteps, ...cymbalSteps],
        kickNotation: g.kick,
        snareNotation: g.snare,
        cymbalNotation: g.cymbal,
        cymbalPiece: g.cymbalPiece,
      }
    }),
  }))
}

function loadCustomFromStorage(): Groove[] {
  try {
    const stored = localStorage.getItem('dpda-custom-grooves')
    return stored ? JSON.parse(stored) : []
  } catch { return [] }
}

function saveCustomToStorage(custom: Groove[]): void {
  try { localStorage.setItem('dpda-custom-grooves', JSON.stringify(custom)) }
  catch { /* ignore */ }
}

const initial: LibraryState = {
  presets: buildPresets(),
  custom: typeof localStorage !== 'undefined' ? loadCustomFromStorage() : [],
}

export const libraryStore = writable<LibraryState>(initial)

export function addCustomGroove(input: { name: string; kick: string; snare: string }): void {
  libraryStore.update(state => {
    const groove: Groove = {
      name: input.name,
      category: 'CUSTOM',
      steps: parseNotation(input.kick, input.snare),
      kickNotation: input.kick,
      snareNotation: input.snare,
    }
    const custom = [...state.custom, groove]
    saveCustomToStorage(custom)
    return { ...state, custom }
  })
}

// Saved phrases are custom grooves with `phrase` set, so they persist in the
// same storage. `loadPhrase` rebuilds the steps when one is loaded.
export function addCustomPhrase(phrase: Phrase): void {
  libraryStore.update(state => {
    const groove: Groove = {
      name: phrase.name,
      category: 'PHRASE',
      steps: [],
      phrase: structuredClone(phrase),
    }
    const custom = [...state.custom, groove]
    saveCustomToStorage(custom)
    return { ...state, custom }
  })
}
