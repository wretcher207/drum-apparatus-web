import { describe, it, expect } from 'vitest'
import { findAnchors, blendPatterns, blendBpm, getAnchors } from '../src/lib/orb/interpolate'
import { GROOVE_LIBRARY } from '../src/lib/constants/grooves'
import { parseNotation } from '../src/lib/midi-engine/pattern-parser'

describe('getAnchors', () => {
  it('returns only presets with orbCoord, subdivisionClass, and bpm', () => {
    const anchors = getAnchors(GROOVE_LIBRARY)
    expect(anchors.length).toBeGreaterThanOrEqual(12)
    for (const a of anchors) {
      expect(a.orbCoord).toBeDefined()
      expect(a.subdivisionClass).toBeDefined()
      expect(a.bpm).toBeGreaterThan(0)
    }
  })
})

describe('findAnchors', () => {
  it('snaps to exact anchor position', () => {
    const anchors = getAnchors(GROOVE_LIBRARY)
    const a = anchors[0]
    const result = findAnchors(a.orbCoord, GROOVE_LIBRARY)
    expect(result.snapped).toBe(true)
    expect(result.anchorA.name).toBe(a.name)
    expect(result.anchorB).toBeNull()
    expect(result.w1).toBe(1)
    expect(result.w2).toBe(0)
  })

  it('snaps when within 8% radius', () => {
    const anchors = getAnchors(GROOVE_LIBRARY)
    const a = anchors[0]
    const nearCoord = { x: a.orbCoord.x + 0.04, y: a.orbCoord.y + 0.04 }
    const result = findAnchors(nearCoord, GROOVE_LIBRARY)
    expect(result.snapped).toBe(true)
    expect(result.anchorA.name).toBe(a.name)
  })

  it('returns two anchors of the same subdivisionClass when between them', () => {
    const straight16 = getAnchors(GROOVE_LIBRARY).filter(a => a.subdivisionClass === 'straight-16')
    expect(straight16.length).toBeGreaterThanOrEqual(2)
    // Pick two anchors that are far apart (>0.2 units) to guarantee midpoint is outside snap radius
    let aA = straight16[0], aB = straight16[straight16.length - 1]
    for (let i = 0; i < straight16.length; i++) {
      for (let j = i + 1; j < straight16.length; j++) {
        const dx = straight16[i].orbCoord.x - straight16[j].orbCoord.x
        const dy = straight16[i].orbCoord.y - straight16[j].orbCoord.y
        if (Math.sqrt(dx * dx + dy * dy) > 0.3) { aA = straight16[i]; aB = straight16[j] }
      }
    }
    const mid = {
      x: (aA.orbCoord.x + aB.orbCoord.x) / 2,
      y: (aA.orbCoord.y + aB.orbCoord.y) / 2,
    }
    const result = findAnchors(mid, GROOVE_LIBRARY)
    expect(result.anchorB).not.toBeNull()
    expect(result.anchorA.subdivisionClass).toBe(result.anchorB!.subdivisionClass)
  })

  it('weights sum to 1 when two anchors returned', () => {
    // Point clearly between two distant anchors: Metalcore Verse (0.48, 0.22) and Hammer Blast (0.88, 0.9)
    const result = findAnchors({ x: 0.68, y: 0.56 }, GROOVE_LIBRARY)
    if (result.anchorB) {
      expect(result.w1 + result.w2).toBeCloseTo(1, 5)
    }
  })
})

describe('blendPatterns', () => {
  it('returns exact anchor A when w2 is 0', () => {
    const anchors = getAnchors(GROOVE_LIBRARY)
    const a = anchors.find(x => x.name === 'Foundational 4/4')!
    expect(a).toBeDefined()
    const groove = blendPatterns(a, null, 1, 0, 42)
    expect(groove.name).toBe(a.name)
    expect(groove.steps.length).toBeGreaterThan(0)
  })

  it('produces reproducible output for the same seed', () => {
    const anchors = getAnchors(GROOVE_LIBRARY)
    const aA = anchors.find(a => a.name === 'Foundational 4/4')!
    const aB = anchors.find(a => a.name === 'Hammer Blast')!
    const g1 = blendPatterns(aA, aB, 0.5, 0.5, 12345)
    const g2 = blendPatterns(aA, aB, 0.5, 0.5, 12345)
    expect(g1.steps).toEqual(g2.steps)
  })

  it('produces different output for different seeds', () => {
    const anchors = getAnchors(GROOVE_LIBRARY)
    const aA = anchors.find(a => a.name === 'Foundational 4/4')!
    const aB = anchors.find(a => a.name === 'Hammer Blast')!
    const g1 = blendPatterns(aA, aB, 0.5, 0.5, 1)
    const g2 = blendPatterns(aA, aB, 0.5, 0.5, 999999)
    // Very unlikely to be identical — if this fails it's an astronomically rare fluke
    const same = JSON.stringify(g1.steps) === JSON.stringify(g2.steps)
    expect(same).toBe(false)
  })

  it('shared steps always appear in blend output', () => {
    const anchors = getAnchors(GROOVE_LIBRARY)
    const aA = anchors.find(a => a.name === 'Foundational 4/4')!
    const aB = anchors.find(a => a.name === 'Hammer Blast')!
    const groove = blendPatterns(aA, aB, 0.5, 0.5, 0)
    const stepsA = parseNotation(aA.kick, aA.snare)
    const stepsB = parseNotation(aB.kick, aB.snare)
    const sharedKeys = new Set(
      stepsA
        .filter(sa => stepsB.some(sb => sb.step === sa.step && sb.piece === sa.piece))
        .map(s => `${s.step}:${s.piece}`)
    )
    const grooveKeys = new Set(groove.steps.map(s => `${s.step}:${s.piece}`))
    for (const k of sharedKeys) {
      expect(grooveKeys.has(k)).toBe(true)
    }
  })
})

describe('blendBpm', () => {
  it('returns anchorA bpm when no anchorB', () => {
    const anchors = getAnchors(GROOVE_LIBRARY)
    const a = anchors[0]
    expect(blendBpm(a, null, 1, 0)).toBe(a.bpm)
  })

  it('lerps bpm correctly', () => {
    const anchors = getAnchors(GROOVE_LIBRARY)
    const a = anchors[0]
    const b = anchors[1]
    const result = blendBpm(a, b, 0.5, 0.5)
    const expected = Math.round(a.bpm * 0.5 + b.bpm * 0.5)
    expect(result).toBe(expected)
  })
})
