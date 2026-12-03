import { writable } from 'svelte/store'
import type { BlockModifier, KitPiece, Lane, LaneKind, Phrase } from '../types'
import {
  PHRASE_PRESETS, blockLabel, defaultTemplate, fitTemplate, phraseFromShortForm, phraseToShortForm, randomSeed,
  MAX_BLOCK_LENGTH,
} from '../phrase'

// Phrase Builder state. The configurator is only written on Use as groove
// or while previewing.

export type MatrixMode = 'GRID' | 'PHRASE'
export const matrixMode = writable<MatrixMode>('GRID')

export type EditMode = 'ADD' | 'REMOVE' | 'GHOST' | 'ACCENT'
export type ModifierScope = 'type' | 'instance'

export const MAX_LANES = 12

export interface PhraseBuilderState {
  phrase: Phrase
  text: string           // the short-form box, kept even when it does not parse
  error: string | null
  selected: number       // index into phrase.sequence
}

function fresh(phrase: Phrase): PhraseBuilderState {
  const copy = structuredClone(phrase)
  return { phrase: copy, text: phraseToShortForm(copy), error: null, selected: 0 }
}

export const phraseStore = writable<PhraseBuilderState>(fresh(PHRASE_PRESETS[0]))

export function loadIntoBuilder(phrase: Phrase): void {
  phraseStore.set(fresh(phrase))
}

function edit(fn: (phrase: Phrase, state: PhraseBuilderState) => void): void {
  phraseStore.update(state => {
    const next = { ...state, phrase: structuredClone(state.phrase) }
    fn(next.phrase, next)
    return next
  })
}

// Typing in the short-form box. Block lengths that still exist keep their
// parts and modifiers; a parse error keeps the last good phrase.
export function setShortForm(text: string): void {
  phraseStore.update(state => {
    try {
      const parsed = phraseFromShortForm(text)
      const oldByLength = new Map<number, Phrase['blocks'][string]>()
      for (const b of Object.values(state.phrase.blocks)) {
        if (!oldByLength.has(b.length)) oldByLength.set(b.length, b)
      }
      for (const b of Object.values(parsed.blocks)) {
        const old = oldByLength.get(b.length)
        if (old) {
          b.templates = { ...old.templates }
          b.modifiers = structuredClone(old.modifiers)
        }
      }
      const autoNamed = state.phrase.name === state.phrase.source
      const phrase: Phrase = {
        ...state.phrase,
        sequence: parsed.sequence,
        blocks: parsed.blocks,
        source: parsed.source,
        name: autoNamed ? parsed.name : state.phrase.name,
      }
      return { phrase, text, error: null, selected: Math.min(state.selected, parsed.sequence.length - 1) }
    } catch (e) {
      return { ...state, text, error: e instanceof Error ? e.message : String(e) }
    }
  })
}

export function setReset(resetEvery: Phrase['resetEvery']): void {
  edit(p => { p.resetEvery = resetEvery })
}

export function rerollSeed(): void {
  edit(p => { p.seed = randomSeed() })
}

export function selectBlock(index: number): void {
  phraseStore.update(s => ({ ...s, selected: Math.max(0, Math.min(s.phrase.sequence.length - 1, index)) }))
}

// --- Cell editing -----------------------------------------------------------

const ALPHABET: Record<LaneKind, string[]> = {
  kick: ['K', 'k'],
  snare: ['S', 's', 'g', 'f'],
  cymbal: ['X', 'x'],
  aux: ['X', 'x'],
  tom: ['1', '2', '3', '4'],
}

// What a click turns a cell into. Shift+click cycles through the lane's characters.
export function nextChar(kind: LaneKind, current: string, mode: EditMode, shift = false): string {
  const chars = ALPHABET[kind]
  if (shift) {
    const cycle = [...chars, '-']
    return cycle[(cycle.indexOf(current) + 1) % cycle.length]
  }
  if (mode === 'REMOVE') return '-'
  if (mode === 'ACCENT') return chars[0]
  if (mode === 'GHOST') {
    if (kind === 'tom') return current
    const soft = kind === 'snare' ? 'g' : chars[1]
    return current === soft ? '-' : soft
  }
  return current === '-' ? chars[0] : '-'
}

function cleanTemplate(kind: LaneKind, text: string, length: number): string {
  const allowed = ALPHABET[kind]
  return fitTemplate([...text].map(c => (allowed.includes(c) ? c : '-')).join(''), kind, length)
}

export function templateOf(phrase: Phrase, typeId: string, lane: Lane): string {
  const type = phrase.blocks[typeId]
  return fitTemplate(type.templates[lane.id], lane.kind, type.length)
}

export function setTemplate(typeId: string, laneId: string, text: string): void {
  edit(p => {
    const lane = p.lanes.find(l => l.id === laneId)
    const type = p.blocks[typeId]
    if (lane && type) type.templates[laneId] = cleanTemplate(lane.kind, text, type.length)
  })
}

export function setTemplateChar(typeId: string, laneId: string, offset: number, ch: string): void {
  edit(p => {
    const lane = p.lanes.find(l => l.id === laneId)
    const type = p.blocks[typeId]
    if (!lane || !type || offset < 0 || offset >= type.length) return
    const t = [...templateOf(p, typeId, lane)]
    t[offset] = ch
    type.templates[laneId] = t.join('')
  })
}

// Where a global step lands in a bar lane's notation (same rule as the compiler)
export function barIndex(notation: string, step: number, stepsInBar: number): number {
  return notation.length <= stepsInBar ? (step % stepsInBar) % notation.length : step % notation.length
}

export function setBarChar(laneId: string, step: number, stepsInBar: number, ch: string): void {
  edit(p => {
    const lane = p.lanes.find(l => l.id === laneId)
    if (!lane) return
    const n = [...(lane.barNotation || '-'.repeat(stepsInBar))]
    n[barIndex(n.join(''), step, stepsInBar)] = ch
    lane.barNotation = n.join('')
  })
}

// --- Lanes ------------------------------------------------------------------

export function addLane(kind: 'cymbal' | 'aux'): void {
  edit(p => {
    if (p.lanes.length >= MAX_LANES) return
    const prefix = kind === 'cymbal' ? 'cym' : 'aux'
    let n = 1
    while (p.lanes.some(l => l.id === `${prefix}${n}`)) n++
    const piece: KitPiece = kind === 'cymbal' ? 'CHINA_R' : 'HH_PEDAL'
    p.lanes.push({ id: `${prefix}${n}`, kind, follow: 'phrase', piece, muted: false })
  })
}

export function removeLane(laneId: string): void {
  edit(p => {
    const lane = p.lanes.find(l => l.id === laneId)
    if (!lane || (lane.kind !== 'cymbal' && lane.kind !== 'aux')) return
    p.lanes = p.lanes.filter(l => l.id !== laneId)
    for (const b of Object.values(p.blocks)) delete b.templates[laneId]
  })
}

export function setLaneFollow(laneId: string, follow: Lane['follow'], stepsInBar: number): void {
  edit(p => {
    const lane = p.lanes.find(l => l.id === laneId)
    if (!lane) return
    lane.follow = follow
    if (follow === 'bar' && !lane.barNotation) lane.barNotation = '-'.repeat(stepsInBar)
  })
}

export function setLanePiece(laneId: string, piece: KitPiece): void {
  edit(p => {
    const lane = p.lanes.find(l => l.id === laneId)
    if (lane) lane.piece = piece
  })
}

export function toggleLaneMute(laneId: string): void {
  edit(p => {
    const lane = p.lanes.find(l => l.id === laneId)
    if (lane) lane.muted = !lane.muted
  })
}

// --- Blocks -----------------------------------------------------------------

function syncText(p: Phrase, state: PhraseBuilderState): void {
  const autoNamed = p.name === p.source
  p.source = phraseToShortForm(p)
  if (autoNamed) p.name = p.source
  state.text = p.source
  state.error = null
}

export function setBlockLength(typeId: string, length: number): void {
  edit((p, state) => {
    const type = p.blocks[typeId]
    if (!type) return
    type.length = Math.max(1, Math.min(MAX_BLOCK_LENGTH, Math.round(length)))
    for (const lane of p.lanes) {
      if (type.templates[lane.id] !== undefined) {
        type.templates[lane.id] = fitTemplate(type.templates[lane.id], lane.kind, type.length)
      }
    }
    syncText(p, state)
  })
}

// Fork the selected instance into its own block type
export function makeUnique(): void {
  edit((p, state) => {
    const instance = p.sequence[state.selected]
    if (!instance) return
    if (p.sequence.filter(i => i.type === instance.type).length < 2) return
    let n = 0
    while (p.blocks[blockLabel(n)]) n++
    const id = blockLabel(n)
    p.blocks[id] = { ...structuredClone(p.blocks[instance.type]), id }
    instance.type = id
  })
}

function modifierList(p: Phrase, state: PhraseBuilderState, scope: ModifierScope): BlockModifier[] | null {
  const instance = p.sequence[state.selected]
  if (!instance) return null
  if (scope === 'type') return p.blocks[instance.type]?.modifiers ?? null
  return (instance.modifiers ??= [])
}

export function addModifier(scope: ModifierScope, modifier: BlockModifier): void {
  edit((p, state) => { modifierList(p, state, scope)?.push(modifier) })
}

export function setModifier(scope: ModifierScope, index: number, modifier: BlockModifier): void {
  edit((p, state) => {
    const list = modifierList(p, state, scope)
    if (list && index >= 0 && index < list.length) list[index] = modifier
  })
}

export function removeModifier(scope: ModifierScope, index: number): void {
  edit((p, state) => { modifierList(p, state, scope)?.splice(index, 1) })
}

// A modifier of the given kind with sensible starting values
export function defaultModifier(kind: BlockModifier['kind'], phrase: Phrase): BlockModifier {
  const phraseLanes = phrase.lanes.filter(l => l.follow === 'phrase')
  const lane = (phraseLanes.find(l => l.kind === 'kick') ?? phraseLanes[0] ?? phrase.lanes[0]).id
  switch (kind) {
    case 'accentFirst': return { kind, lanes: [lane] }
    case 'velocityRamp': return { kind, lane, from: 60, to: 100 }
    case 'rotate': return { kind, lane: 'all', by: 1 }
    case 'reverse': return { kind, lane: 'all' }
    case 'density': return { kind, lane, amount: -30 }
    case 'ghostFill': return { kind, probability: 30 }
    case 'flamFirst': return { kind }
    case 'crashOnStart': return { kind, piece: 'CRASH_R' }
    case 'mute': return { kind, lanes: [lane] }
  }
}

// "16 / 16 steps" when the phrase fits the bar, otherwise how long until it lines up again
export function readout(phraseLength: number, stepsInBar: number, realignBars: number): string {
  if (realignBars <= 1) return `${phraseLength} / ${stepsInBar} steps`
  return `${phraseLength} steps against ${stepsInBar}, lines up again after ${realignBars} bars`
}

export { defaultTemplate }
