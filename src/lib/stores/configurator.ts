import { writable, get } from 'svelte/store'
import type { ConfiguratorState, KitPiece, Phrase } from '../types'
import { MIDI_MAP_PRESETS } from '../constants/midi-maps'
import { TIME_SIGNATURES } from '../constants/time-signatures'
import { parseNotation, parseCymbalNotation } from '../midi-engine/pattern-parser'
import { compilePhrase } from '../phrase/compiler'

function createDefaultState(): ConfiguratorState {
  const defaultKick = 'K---K---K---K---'
  const defaultSnare = '----S-------S---'
  const defaultCymbal = 'X-X-X-X-X-X-X-X-'
  const defaultCymbalPiece: KitPiece = 'HH_CLOSED_TIP'
  return {
    pattern: {
      name: 'Foundational 4/4',
      category: 'THALL',
      steps: [
        ...parseNotation(defaultKick, defaultSnare),
        ...parseCymbalNotation(defaultCymbal, defaultCymbalPiece),
      ],
      kickNotation: defaultKick,
      snareNotation: defaultSnare,
      cymbalNotation: defaultCymbal,
      cymbalPiece: defaultCymbalPiece,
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
    overlay: {
      kick: '',
      snare: '',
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

export function loadGroove(
  kick: string,
  snare: string,
  name: string,
  category: string,
  cymbal?: string,
  cymbalPiece?: KitPiece,
): void {
  const baseSteps = parseNotation(kick, snare)
  const cymbalSteps = (cymbal && cymbalPiece)
    ? parseCymbalNotation(cymbal, cymbalPiece)
    : []
  // Auto-match time signature to the groove's step count so 7/8 grooves
  // load in 7/8, 5/4 in 5/4, etc. Falls back to current TS if no match.
  const matchedTS = TIME_SIGNATURES.find(t => t.steps === kick.length)
  configuratorStore.update(state => ({
    ...state,
    pattern: {
      name,
      category,
      steps: [...baseSteps, ...cymbalSteps],
      kickNotation: kick,
      snareNotation: snare,
      cymbalNotation: cymbal,
      cymbalPiece,
    },
    timeSignature: matchedTS ?? state.timeSignature,
    overlay: { kick: '', snare: '' },
  }))
}

// Load a counting-block phrase as the current groove. The generator and the
// preview compile the phrase themselves; `steps` holds bar 1 only, so older
// components that read `pattern.steps` still see a valid one-bar pattern.
export function loadPhrase(phrase: Phrase): void {
  const copy = structuredClone(phrase)
  configuratorStore.update(state => {
    const stepsInBar = state.timeSignature.steps
    const { steps } = compilePhrase(copy, stepsInBar, state.loopLength)
    // A cymbal lane with hits replaces the power hand
    const cymbalPieces = new Set(
      copy.lanes.filter(l => l.kind === 'cymbal' && !l.muted).map(l => l.piece ?? 'RIDE_TIP'),
    )
    return {
      ...state,
      pattern: {
        name: copy.name,
        category: 'PHRASE',
        steps: steps.filter(e => e.step < stepsInBar),
        phrase: copy,
        suppressPowerHand: steps.some(e => cymbalPieces.has(e.piece)),
      },
      overlay: { kick: '', snare: '' },
    }
  })
}

export function getConfigSnapshot(): ConfiguratorState {
  return structuredClone(get(configuratorStore))
}
