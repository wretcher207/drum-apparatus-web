import type { Groove, StepEvent, SubdivisionClass } from '../types'
import type { PresetGroove, GrooveCategory } from '../constants/grooves'
import { parseNotation } from '../midi-engine/pattern-parser'

export interface OrbCoord { x: number; y: number }

export interface AnchorPreset extends PresetGroove {
  orbCoord: OrbCoord
  subdivisionClass: SubdivisionClass
  bpm: number
}

export interface AnchorResult {
  anchorA: AnchorPreset
  anchorB: AnchorPreset | null
  w1: number
  w2: number
  snapped: boolean
}

const SNAP_RADIUS = 0.08

function dist(a: OrbCoord, b: OrbCoord): number {
  const dx = a.x - b.x
  const dy = a.y - b.y
  return Math.sqrt(dx * dx + dy * dy)
}

// Seeded RNG (mulberry32)
function makeRng(seed: number): () => number {
  let s = seed >>> 0
  return () => {
    s += 0x6d2b79f5
    let t = Math.imul(s ^ (s >>> 15), 1 | s)
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function getAnchors(library: GrooveCategory[]): AnchorPreset[] {
  const anchors: AnchorPreset[] = []
  for (const cat of library) {
    for (const g of cat.grooves) {
      if (g.orbCoord && g.subdivisionClass && g.bpm !== undefined) {
        anchors.push(g as AnchorPreset)
      }
    }
  }
  return anchors
}

export function findAnchors(coord: OrbCoord, library: GrooveCategory[]): AnchorResult {
  const allAnchors = getAnchors(library)
  if (allAnchors.length === 0) {
    throw new Error('No anchors defined in library')
  }

  // Sort all anchors by distance
  const sorted = [...allAnchors].sort((a, b) => dist(coord, a.orbCoord) - dist(coord, b.orbCoord))
  const nearest = sorted[0]

  // Snap check
  if (dist(coord, nearest.orbCoord) <= SNAP_RADIUS) {
    return { anchorA: nearest, anchorB: null, w1: 1, w2: 0, snapped: true }
  }

  // Filter to same subdivisionClass as nearest
  const sameClass = sorted.filter(a => a.subdivisionClass === nearest.subdivisionClass)

  if (sameClass.length < 2) {
    return { anchorA: nearest, anchorB: null, w1: 1, w2: 0, snapped: false }
  }

  const a = sameClass[0]
  const b = sameClass[1]
  const dA = dist(coord, a.orbCoord)
  const dB = dist(coord, b.orbCoord)

  // Inverse-distance weights, normalized
  const wA = dB === 0 ? 1 : 1 / dA
  const wB = dA === 0 ? 0 : 1 / dB
  const total = wA + wB

  return {
    anchorA: a,
    anchorB: b,
    w1: wA / total,
    w2: wB / total,
    snapped: false,
  }
}

export function blendPatterns(
  anchorA: AnchorPreset,
  anchorB: AnchorPreset | null,
  w1: number,
  w2: number,
  seed: number,
): Groove {
  if (!anchorB || w2 < 0.001) {
    return {
      name: anchorA.name,
      category: anchorA.name,
      steps: parseNotation(anchorA.kick, anchorA.snare),
      kickNotation: anchorA.kick,
      snareNotation: anchorA.snare,
      subdivisionClass: anchorA.subdivisionClass,
    }
  }

  const rng = makeRng(seed)

  const stepsA = parseNotation(anchorA.kick, anchorA.snare)
  const stepsB = parseNotation(anchorB.kick, anchorB.snare)

  // Build maps keyed by step+piece
  type StepKey = `${number}:${string}`
  const mapA = new Map<StepKey, StepEvent>()
  const mapB = new Map<StepKey, StepEvent>()
  for (const s of stepsA) mapA.set(`${s.step}:${s.piece}`, s)
  for (const s of stepsB) mapB.set(`${s.step}:${s.piece}`, s)

  const allKeys = new Set<StepKey>([...mapA.keys(), ...mapB.keys()])
  const blended: StepEvent[] = []

  for (const key of allKeys) {
    const sA = mapA.get(key)
    const sB = mapB.get(key)

    if (sA && sB) {
      // Shared: always fire, lerp velocity
      blended.push({
        ...sA,
        velocity: Math.round(sA.velocity * w1 + sB.velocity * w2),
      })
    } else if (sA) {
      // Only in A: fire with probability w1
      if (rng() < w1) blended.push(sA)
    } else if (sB) {
      // Only in B: fire with probability w2
      if (rng() < w2) blended.push(sB)
    }
  }

  // Sort by step for clean output
  blended.sort((a, b) => a.step - b.step)

  return {
    name: `Blend: ${anchorA.name} × ${anchorB.name}`,
    category: 'BLEND',
    steps: blended,
    subdivisionClass: anchorA.subdivisionClass,
  }
}

export function blendBpm(
  anchorA: AnchorPreset,
  anchorB: AnchorPreset | null,
  w1: number,
  w2: number,
): number {
  if (!anchorB) return anchorA.bpm
  return Math.round(anchorA.bpm * w1 + anchorB.bpm * w2)
}
