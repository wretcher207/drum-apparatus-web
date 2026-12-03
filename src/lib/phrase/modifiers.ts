import type { Articulation, BlockModifier, KitPiece, Lane, LaneKind } from '../types'

export const GHOST_MIN = 45
export const GHOST_MAX = 55
const GHOST_TEMPLATE_VELOCITY = 50

export interface Hit {
  piece: KitPiece
  velocity: number
  articulation: Articulation
}

// An event inside one block. laneId is null for hits no lane owns (crashOnStart).
export interface BlockEvent extends Hit {
  offset: number
  laneId: string | null
}

// One template character to a hit. Same alphabet as the notation parser.
// Kick feet follow the global step: even steps right, odd steps left.
export function charToHit(kind: LaneKind, ch: string, globalStep: number, piece?: KitPiece): Hit | null {
  switch (kind) {
    case 'kick': {
      const foot: KitPiece = globalStep % 2 === 1 ? 'KICK_L' : 'KICK_R'
      if (ch === 'K') return { piece: foot, velocity: 127, articulation: 'hard' }
      if (ch === 'k') return { piece: foot, velocity: 110, articulation: 'soft' }
      return null
    }
    case 'snare':
      if (ch === 'S') return { piece: 'SNARE', velocity: 127, articulation: 'hard' }
      if (ch === 's') return { piece: 'SNARE', velocity: 110, articulation: 'soft' }
      if (ch === 'g') return { piece: 'SNARE_GHOST', velocity: GHOST_TEMPLATE_VELOCITY, articulation: 'ghost' }
      if (ch === 'f') return { piece: 'SNARE_FLAM', velocity: 115, articulation: 'flam' }
      return null
    case 'tom':
      if (ch >= '1' && ch <= '4') return { piece: `TOM_${ch}` as KitPiece, velocity: 115, articulation: 'hard' }
      return null
    case 'cymbal':
    case 'aux': {
      const p = piece ?? 'RIDE_TIP'
      if (ch === 'X') return { piece: p, velocity: 100, articulation: 'normal' }
      if (ch === 'x') return { piece: p, velocity: 70, articulation: 'soft' }
      return null
    }
  }
}

// A phrase lane with no template: the kick marks the start of the block,
// every other lane rests.
export function defaultTemplate(kind: LaneKind, length: number): string {
  return kind === 'kick' ? 'K' + '-'.repeat(length - 1) : '-'.repeat(length)
}

export function fitTemplate(template: string | undefined, kind: LaneKind, length: number): string {
  if (template === undefined) return defaultTemplate(kind, length)
  return template.slice(0, length).padEnd(length, '-')
}

// Modifiers split to one entry per lane, so "same kind, same lane" is one key.
type FlatModifier =
  | { kind: 'rotate'; lane: string; by: number }
  | { kind: 'reverse'; lane: string }
  | { kind: 'density'; lane: string; amount: number }
  | { kind: 'accentFirst'; lane: string }
  | { kind: 'velocityRamp'; lane: string; from: number; to: number }
  | { kind: 'flamFirst' }
  | { kind: 'ghostFill'; probability: number }
  | { kind: 'crashOnStart'; piece: KitPiece }
  | { kind: 'mute'; lane: string }

const ORDER: FlatModifier['kind'][] = [
  'rotate', 'reverse', 'density', 'accentFirst', 'velocityRamp', 'flamFirst', 'ghostFill', 'crashOnStart', 'mute',
]

function flatten(mods: BlockModifier[], laneIds: string[]): FlatModifier[] {
  const out: FlatModifier[] = []
  for (const m of mods) {
    switch (m.kind) {
      case 'rotate':
        for (const lane of m.lane === 'all' ? laneIds : [m.lane]) out.push({ kind: 'rotate', lane, by: m.by })
        break
      case 'reverse':
        for (const lane of m.lane === 'all' ? laneIds : [m.lane]) out.push({ kind: 'reverse', lane })
        break
      case 'accentFirst':
      case 'mute':
        for (const lane of m.lanes) out.push({ kind: m.kind, lane })
        break
      default:
        out.push(m)
    }
  }
  // A modifier that names a lane the phrase does not have is ignored
  return out.filter(m => !('lane' in m) || laneIds.includes(m.lane))
}

// Type modifiers first, then the instance's own. Same kind on the same lane:
// the instance's one wins.
function mergeModifiers(typeMods: BlockModifier[], instanceMods: BlockModifier[], laneIds: string[]): FlatModifier[] {
  const merged = new Map<string, FlatModifier>()
  for (const m of [...flatten(typeMods, laneIds), ...flatten(instanceMods, laneIds)]) {
    merged.set('lane' in m ? `${m.kind}:${m.lane}` : m.kind, m)
  }
  const all = [...merged.values()]
  return ORDER.flatMap(kind => all.filter(m => m.kind === kind))
}

function rotate(s: string, by: number): string {
  const k = ((by % s.length) + s.length) % s.length
  return k === 0 ? s : s.slice(-k) + s.slice(0, -k)
}

function changeDensity(s: string, amount: number, kind: LaneKind, rng: () => number): string {
  const chars = [...s]
  if (amount < 0) {
    const first = chars.findIndex(c => c !== '-')
    for (let i = first + 1; i < chars.length; i++) {
      if (first >= 0 && chars[i] !== '-' && rng() * 100 < -amount) chars[i] = '-'
    }
  } else if (amount > 0) {
    // Never adds snare or tom hits
    const add = kind === 'kick' ? 'k' : (kind === 'cymbal' || kind === 'aux') ? 'x' : null
    if (add) {
      for (let i = 0; i < chars.length; i++) {
        if (chars[i] === '-' && rng() * 100 < amount) chars[i] = add
      }
    }
  }
  return chars.join('')
}

function firstIn(events: BlockEvent[], test: (e: BlockEvent) => boolean): BlockEvent | undefined {
  return events.filter(test).sort((a, b) => a.offset - b.offset)[0]
}

export interface RenderBlockInput {
  lanes: Lane[]                       // unmuted phrase lanes
  templates: Record<string, string>
  length: number
  startStep: number                   // global step of the block's first step
  typeModifiers: BlockModifier[]
  instanceModifiers: BlockModifier[]
  rng: () => number
}

// One block instance to events, offsets 0 .. length - 1.
export function renderBlock(input: RenderBlockInput): BlockEvent[] {
  const { lanes, length, startStep, rng } = input
  const laneIds = lanes.map(l => l.id)
  const laneById = new Map(lanes.map(l => [l.id, l]))
  const mods = mergeModifiers(input.typeModifiers, input.instanceModifiers, laneIds)

  const strings = new Map<string, string>()
  for (const lane of lanes) strings.set(lane.id, fitTemplate(input.templates[lane.id], lane.kind, length))

  // rotate, reverse and density work on the template text
  for (const m of mods) {
    if (m.kind === 'rotate') strings.set(m.lane, rotate(strings.get(m.lane)!, m.by))
    else if (m.kind === 'reverse') strings.set(m.lane, [...strings.get(m.lane)!].reverse().join(''))
    else if (m.kind === 'density') strings.set(m.lane, changeDensity(strings.get(m.lane)!, m.amount, laneById.get(m.lane)!.kind, rng))
  }

  let events: BlockEvent[] = []
  for (const lane of lanes) {
    const s = strings.get(lane.id)!
    for (let offset = 0; offset < length; offset++) {
      const hit = charToHit(lane.kind, s[offset], startStep + offset, lane.piece)
      if (hit) events.push({ ...hit, offset, laneId: lane.id })
    }
  }

  // The rest work on the events
  for (const m of mods) {
    switch (m.kind) {
      case 'accentFirst': {
        const e = firstIn(events, e => e.laneId === m.lane && e.articulation !== 'ghost')
        if (e) {
          e.velocity = 127
          if (e.articulation === 'soft' || e.articulation === 'normal') e.articulation = 'hard'
        }
        break
      }
      case 'velocityRamp':
        for (const e of events) {
          // Ghosts keep their own range
          if (e.laneId !== m.lane || e.articulation === 'ghost') continue
          const t = length > 1 ? e.offset / (length - 1) : 0
          e.velocity = Math.round(e.velocity * (m.from + (m.to - m.from) * t) / 100)
        }
        break
      case 'flamFirst': {
        const e = firstIn(events, e => e.piece === 'SNARE')
        if (e) {
          e.piece = 'SNARE_FLAM'
          e.velocity = 115
          e.articulation = 'flam'
        }
        break
      }
      case 'ghostFill': {
        const snare = lanes.find(l => l.kind === 'snare')
        if (!snare) break
        const taken = new Set(events.filter(e => e.laneId === snare.id).map(e => e.offset))
        for (let offset = 0; offset < length; offset++) {
          if (taken.has(offset)) continue
          if (rng() * 100 < m.probability) {
            const velocity = GHOST_MIN + Math.floor(rng() * (GHOST_MAX - GHOST_MIN + 1))
            events.push({ offset, laneId: snare.id, piece: 'SNARE_GHOST', velocity, articulation: 'ghost' })
          }
        }
        break
      }
      case 'crashOnStart':
        events.push({ offset: 0, laneId: null, piece: m.piece, velocity: 127, articulation: 'hard' })
        break
      case 'mute':
        events = events.filter(e => e.laneId !== m.lane)
        break
    }
  }

  return events
}
