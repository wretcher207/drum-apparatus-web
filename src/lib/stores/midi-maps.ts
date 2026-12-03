import { writable } from 'svelte/store'
import { MIDI_MAP_PRESETS } from '../constants/midi-maps'
import type { MidiMap, MidiMapPreset } from '../types'

const STORAGE_KEY = 'dpda-custom-midi-maps'

function load(): MidiMapPreset[] {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    return stored ? JSON.parse(stored) : []
  } catch { return [] }
}

// Kit maps the user saved from the map editor
export const customMidiMaps = writable<MidiMapPreset[]>(typeof localStorage !== 'undefined' ? load() : [])

// Save a map under a name; the same name again overwrites it.
// Returns false when the name belongs to a built-in map.
export function saveCustomMidiMap(name: string, map: MidiMap): boolean {
  if (MIDI_MAP_PRESETS.some(p => p.name === name)) return false
  customMidiMaps.update(list => {
    const next = [...list.filter(p => p.name !== name), { name, map: { ...map } }]
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(next)) } catch { /* ignore */ }
    return next
  })
  return true
}
