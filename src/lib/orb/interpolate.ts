import type { Groove, StepEvent, SubdivisionClass, Articulation, KitPiece } from '../types'
import type { PresetGroove, GrooveCategory } from '../constants/grooves'
import { parseNotation } from '../midi-engine/pattern-parser'

export interface OrbCoord { x: number; y: number }

export interface AnchorPreset extends PresetGroove {
  orbCoord: OrbCoord
  subdivisionClass: SubdivisionClass
  bpm: number
}

export interface AnchorWeight {
  anchor: AnchorPreset
  weight: number    // normalized 0..1; sum of all weights = 1
  distance: number  // raw Euclidean distance to orb
}

export interface BlendResult {
  weights: AnchorWeight[]  // descending by weight, length 1..K
}

const DEFAULT_K = 4
const ZERO_DIST_THRESHOLD = 0.005       // exact-anchor numerical hygiene
const INVERSE_DIST_EPSILON = 0.01       // softens 1/d² near zero
const CROSS_CLASS_PENALTY = 0.5         // cross-subdivision-class weight reduction
const VELOCITY_FLOOR = 12               // below this MIDI velocity, drop the step

function dist(a: OrbCoord, b: OrbCoord): number {
  const dx = a.x - b.x
  const dy = a.y - b.y
  return Math.sqrt(dx * dx + dy * dy)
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

/**
 * Compute a smooth K-nearest blend at the given orb coordinate.
 * - Uses inverse-distance-squared weights so influence falls off fast but smoothly.
 * - Cross-subdivision-class anchors get a soft penalty rather than hard filtering,
 *   so dragging across a class boundary leans rather than clicks.
 * - When the orb sits exactly on an anchor (e.g., direct click), returns that
 *   single anchor at weight 1 — purely numerical, not a UI snap.
 */
export function computeBlend(
  coord: OrbCoord,
  library: GrooveCategory[],
  k: number = DEFAULT_K,
): BlendResult {
  const allAnchors = getAnchors(library)
  if (allAnchors.length === 0) throw new Error('No anchors defined in library')

  const distances = allAnchors
    .map(a => ({ anchor: a, distance: dist(coord, a.orbCoord) }))
    .sort((a, b) => a.distance - b.distance)

  // Numerical hygiene: orb sitting exactly on an anchor.
  if (distances[0].distance < ZERO_DIST_THRESHOLD) {
    return { weights: [{ anchor: distances[0].anchor, weight: 1, distance: distances[0].distance }] }
  }

  const topK = distances.slice(0, Math.min(k, distances.length))
  const primaryClass = topK[0].anchor.subdivisionClass

  const raw = topK.map(t => {
    const d = t.distance
    const invSq = 1 / (d * d + INVERSE_DIST_EPSILON * INVERSE_DIST_EPSILON)
    const classPenalty = t.anchor.subdivisionClass === primaryClass ? 1 : CROSS_CLASS_PENALTY
    return { anchor: t.anchor, distance: t.distance, weight: invSq * classPenalty }
  })

  const total = raw.reduce((s, r) => s + r.weight, 0)
  const weights = raw.map(r => ({ ...r, weight: r.weight / total }))

  return { weights }
}

/**
 * Build a Groove from blend weights using continuous velocity scaling.
 * Every step that appears in any source anchor is included (modulo VELOCITY_FLOOR);
 * its velocity is the weighted sum of its source-anchor velocities. No RNG, no
 * step-by-step coin flips — steps fade in/out smoothly as weights shift.
 */
export function blendPatterns(weights: AnchorWeight[]): Groove {
  if (weights.length === 0) throw new Error('blendPatterns: empty weights')

  if (weights.length === 1) {
    const a = weights[0].anchor
    return {
      name: a.name,
      category: a.name,
      steps: parseNotation(a.kick, a.snare),
      kickNotation: a.kick,
      snareNotation: a.snare,
      subdivisionClass: a.subdivisionClass,
    }
  }

  type StepKey = `${number}:${string}`
  const stepMaps = weights.map(w => {
    const steps = parseNotation(w.anchor.kick, w.anchor.snare)
    const map = new Map<StepKey, StepEvent>()
    for (const s of steps) map.set(`${s.step}:${s.piece}`, s)
    return { weight: w.weight, map }
  })

  const allKeys = new Set<StepKey>()
  for (const sm of stepMaps) for (const k of sm.map.keys()) allKeys.add(k)

  const blended: StepEvent[] = []
  for (const key of allKeys) {
    let weightedVelocity = 0
    let articulation: Articulation = 'normal'
    let piece: KitPiece | null = null
    let step = 0
    for (const sm of stepMaps) {
      const ev = sm.map.get(key)
      if (ev) {
        weightedVelocity += ev.velocity * sm.weight
        articulation = ev.articulation
        piece = ev.piece
        step = ev.step
      }
    }
    const finalVel = Math.round(weightedVelocity)
    if (finalVel >= VELOCITY_FLOOR && piece !== null) {
      blended.push({
        step,
        piece,
        velocity: Math.max(1, Math.min(127, finalVel)),
        articulation,
      })
    }
  }

  blended.sort((a, b) => a.step - b.step)

  const top0 = weights[0].anchor
  const top1 = weights[1].weight > 0.1 ? weights[1].anchor : null
  const name = top1 ? `${top0.name} × ${top1.name}` : top0.name

  return {
    name,
    category: 'BLEND',
    steps: blended,
    subdivisionClass: top0.subdivisionClass,
  }
}

/** Linearly interpolate BPM across the blend weights. */
export function blendBpm(weights: AnchorWeight[]): number {
  let bpm = 0
  for (const w of weights) bpm += w.anchor.bpm * w.weight
  return Math.round(bpm)
}
