import { writable, get } from 'svelte/store'
import type { ConfiguratorState } from '../types'
import { MIDI_MAP_PRESETS } from '../constants/midi-maps'
import { TIME_SIGNATURES } from '../constants/time-signatures'
import { parseNotation } from '../midi-engine/pattern-parser'
import type { OrbCoord, AnchorResult } from '../orb/interpolate'
import { findAnchors, blendPatterns, blendBpm } from '../orb/interpolate'
import { GROOVE_LIBRARY } from '../constants/grooves'

function createDefaultState(): ConfiguratorState {
  return {
    pattern: {
      name: 'Foundational 4/4',
      category: 'THALL',
      steps: parseNotation('K---K---K---K---', '----S-------S---'),
      kickNotation: 'K---K---K---K---',
      snareNotation: '----S-------S---',
    },
    midiMap: {
      presetName: MIDI_MAP_PRESETS[0].name,
      map: { ...MIDI_MAP_PRESETS[0].map },
    },
    timeSignature: TIME_SIGNATURES[0],
    bpm: 120,
    loopLength: 4,
    powerHand: {
      instrument: 'HH_OPEN_1',
      subdivision: '8th Notes',
      velocity: 90,
      varianceAmount: 40,
    },
    dynamics: {
      humanize: 45,
      pushPull: 0,
      velocityMode: 1,
      leftFootStrength: 92,
    },
    fill: {
      enabled: true,
      velocity: 115,
      toms: ['TOM_1', 'TOM_2'],
      direction: 'alternating',
      length: 4,
      crash: 'CRASH_R',
    },
  }
}

export const configuratorStore = writable<ConfiguratorState>(createDefaultState())

export function resetConfigurator(): void {
  configuratorStore.set(createDefaultState())
}

export function loadGroove(kick: string, snare: string, name: string, category: string): void {
  configuratorStore.update(state => ({
    ...state,
    pattern: {
      name,
      category,
      steps: parseNotation(kick, snare),
      kickNotation: kick,
      snareNotation: snare,
    },
  }))
}

export function getConfigSnapshot(): ConfiguratorState {
  return structuredClone(get(configuratorStore))
}

// Stable session seed so the same orb position gives the same pattern within a session
const SESSION_SEED = Math.floor(Math.random() * 0x7fffffff)

export function loadOrbBlend(coord: OrbCoord): AnchorResult {
  const result = findAnchors(coord, GROOVE_LIBRARY)
  const { anchorA, anchorB, w1, w2 } = result

  // Derive a deterministic seed from orb position + session seed
  const posSeed = SESSION_SEED ^ (Math.round(coord.x * 1000) * 1000 + Math.round(coord.y * 1000))

  const pattern = blendPatterns(anchorA, anchorB, w1, w2, posSeed)
  const bpm = blendBpm(anchorA, anchorB, w1, w2)

  configuratorStore.update(state => ({ ...state, pattern, bpm }))
  return result
}
