import { describe, it, expect } from 'vitest'
import { compilePhrase, phraseFromShortForm } from '../src/lib/phrase'
import type { BlockModifier, KitPiece, Lane, Phrase, StepEvent } from '../src/lib/types'

const kickLane: Lane = { id: 'kick', kind: 'kick', follow: 'phrase', muted: false }
const snareLane: Lane = { id: 'snare', kind: 'snare', follow: 'phrase', muted: false }
const cymLane: Lane = { id: 'cym1', kind: 'cymbal', follow: 'phrase', piece: 'HH_CLOSED_TIP', muted: false }

function phrase(text: string, lanes: Lane[]): Phrase {
  return { ...phraseFromShortForm(text), lanes, resetEvery: 1 }
}

const isKick = (e: StepEvent) => e.piece === 'KICK_R' || e.piece === 'KICK_L'
const stepsOf = (events: StepEvent[], ...pieces: KitPiece[]) =>
  events.filter(e => pieces.includes(e.piece)).map(e => e.step)

// One 8-step block per half bar with the given type modifiers
function oneBlock(templates: Record<string, string>, modifiers: BlockModifier[], lanes: Lane[], seed = 1): StepEvent[] {
  const p = phrase('8', lanes)
  p.blocks.A.templates = templates
  p.blocks.A.modifiers = modifiers
  p.seed = seed
  return compilePhrase(p, 8, 1).steps
}

describe('block modifiers', () => {
  it('F: ghostFill only adds SNARE_GHOST at 45 to 55 on empty snare steps', () => {
    for (const probability of [30, 100]) {
      const p = phrase('3+3+5+5', [kickLane, snareLane])
      p.blocks.A.templates = { snare: 'S--' }
      p.blocks.B.templates = { snare: '--s-g' }
      p.blocks.A.modifiers = [{ kind: 'ghostFill', probability }]
      p.blocks.B.modifiers = [{ kind: 'ghostFill', probability }]
      const { steps } = compilePhrase(p, 16, 4)

      const filled = steps.filter(e => e.piece === 'SNARE_GHOST')
      const templateGhosts = [10, 15].flatMap(s => [0, 16, 32, 48].map(bar => bar + s))
      const snareHits = [0, 3, 8, 13].flatMap(s => [0, 16, 32, 48].map(bar => bar + s)).sort((a, b) => a - b)

      expect(stepsOf(steps, 'SNARE')).toEqual(snareHits)
      expect(steps.filter(e => e.piece === 'SNARE_FLAM')).toEqual([])
      for (const g of filled) {
        expect(g.velocity).toBeGreaterThanOrEqual(45)
        expect(g.velocity).toBeLessThanOrEqual(55)
        expect(snareHits).not.toContain(g.step)
      }
      const added = filled.filter(g => !templateGhosts.includes(g.step))
      if (probability === 100) expect(added).toHaveLength(64 - snareHits.length - templateGhosts.length)
      else expect(added.length).toBeGreaterThan(0)
    }
  })

  it('ghostFill does nothing when the snare is a bar lane or missing', () => {
    const mods: BlockModifier[] = [{ kind: 'ghostFill', probability: 100 }]
    const barSnare: Lane = { id: 'snare', kind: 'snare', follow: 'bar', barNotation: '----S---', muted: false }
    expect(stepsOf(oneBlock({}, mods, [kickLane, barSnare]), 'SNARE_GHOST')).toEqual([])
    expect(stepsOf(oneBlock({}, mods, [kickLane]), 'SNARE_GHOST')).toEqual([])
  })

  it('U: an instance modifier changes one block; a type modifier still reaches both', () => {
    const p = phrase('3+3+5+5', [kickLane])
    p.blocks.B.templates = { kick: 'K-k--' }
    p.blocks.B.modifiers = [{ kind: 'crashOnStart', piece: 'CRASH_R' }]
    p.sequence[3].modifiers = [{ kind: 'reverse', lane: 'kick' }]
    const { steps } = compilePhrase(p, 16, 1)
    // First B at step 6 keeps K-k--, second B at step 11 plays --k-K
    expect(steps.filter(isKick).map(e => e.step)).toEqual([0, 3, 6, 8, 13, 15])
    expect(stepsOf(steps, 'CRASH_R')).toEqual([6, 11])
  })

  it('instance modifier wins over the same kind on the same lane', () => {
    const p = phrase('4+4', [kickLane])
    p.blocks.A.templates = { kick: 'K---' }
    p.blocks.A.modifiers = [{ kind: 'rotate', lane: 'kick', by: 1 }]
    p.sequence[1].modifiers = [{ kind: 'rotate', lane: 'kick', by: 3 }]
    expect(compilePhrase(p, 8, 1).steps.map(e => e.step)).toEqual([1, 7])
  })

  it('V: seeds 1 and 2 are not the same randomness shifted one block', () => {
    const perBlock = (seed: number) => {
      const p = phrase('(4)x8', [snareLane])
      p.resetEvery = 'loop'
      p.seed = seed
      p.blocks.A.modifiers = [{ kind: 'ghostFill', probability: 50 }]
      const { steps } = compilePhrase(p, 16, 2)
      return Array.from({ length: 8 }, (_, i) =>
        steps.filter(e => Math.floor(e.step / 4) === i).map(e => `${e.step % 4}:${e.velocity}`).join(' '))
    }
    const one = perBlock(1)
    const two = perBlock(2)
    expect(two).not.toEqual(one)
    expect(two.slice(0, 7)).not.toEqual(one.slice(1))
    expect(two.slice(1)).not.toEqual(one.slice(0, 7))
  })

  it('rotate and reverse work on the template inside the block', () => {
    expect(oneBlock({ kick: 'K--k----' }, [{ kind: 'rotate', lane: 'kick', by: 2 }], [kickLane]).map(e => e.step)).toEqual([2, 5])
    expect(oneBlock({ kick: 'K--k----' }, [{ kind: 'reverse', lane: 'kick' }], [kickLane]).map(e => e.step)).toEqual([4, 7])
    const all = oneBlock({ kick: 'K-------', cym1: 'X-------' }, [{ kind: 'reverse', lane: 'all' }], [kickLane, cymLane])
    expect(all.map(e => e.step)).toEqual([7, 7])
  })

  it('density -100 keeps only the first hit; +100 fills kicks and cymbals but never snare', () => {
    expect(oneBlock({ kick: 'K-k-k-k-' }, [{ kind: 'density', lane: 'kick', amount: -100 }], [kickLane]).map(e => e.step)).toEqual([0])
    const full = oneBlock(
      { kick: 'K-------', cym1: 'X-------', snare: '----S---' },
      [
        { kind: 'density', lane: 'kick', amount: 100 },
        { kind: 'density', lane: 'cym1', amount: 100 },
        { kind: 'density', lane: 'snare', amount: 100 },
      ],
      [kickLane, snareLane, cymLane],
    )
    expect(full.filter(isKick)).toHaveLength(8)
    expect(stepsOf(full, 'HH_CLOSED_TIP')).toHaveLength(8)
    expect(stepsOf(full, 'SNARE')).toEqual([4])
    expect(full.filter(isKick).slice(1).every(e => e.velocity === 110)).toBe(true)
  })

  it('accentFirst lifts the first hit to 127 and leaves the rest', () => {
    const events = oneBlock({ kick: '-k-k----' }, [{ kind: 'accentFirst', lanes: ['kick'] }], [kickLane])
    expect(events.map(e => [e.step, e.velocity, e.articulation])).toEqual([[1, 127, 'hard'], [3, 110, 'soft']])
  })

  it('velocityRamp scales hits across the block and leaves ghosts alone', () => {
    const events = oneBlock(
      { cym1: 'X------X', snare: '---g----' },
      [
        { kind: 'velocityRamp', lane: 'cym1', from: 50, to: 100 },
        { kind: 'velocityRamp', lane: 'snare', from: 200, to: 200 },
      ],
      [snareLane, cymLane],
    )
    expect(events.map(e => [e.piece, e.velocity])).toEqual([
      ['HH_CLOSED_TIP', 50], ['SNARE_GHOST', 50], ['HH_CLOSED_TIP', 100],
    ])
  })

  it('flamFirst turns only the first snare hit into a flam', () => {
    const events = oneBlock({ snare: '--S---S-' }, [{ kind: 'flamFirst' }], [snareLane])
    expect(events.map(e => [e.step, e.piece, e.velocity])).toEqual([[2, 'SNARE_FLAM', 115], [6, 'SNARE', 127]])
  })

  it('crashOnStart adds the piece at 127 on the first step', () => {
    const events = oneBlock({}, [{ kind: 'crashOnStart', piece: 'CHINA_R' }], [kickLane])
    expect(events.find(e => e.piece === 'CHINA_R')).toMatchObject({ step: 0, velocity: 127 })
  })

  it('mute drops the named lanes for that block only', () => {
    const p = phrase('4+4', [kickLane, cymLane])
    p.blocks.A.templates = { kick: 'K---', cym1: 'X-X-' }
    p.sequence[1].modifiers = [{ kind: 'mute', lanes: ['cym1'] }]
    const { steps } = compilePhrase(p, 8, 1)
    expect(stepsOf(steps, 'HH_CLOSED_TIP')).toEqual([0, 2])
    expect(steps.filter(isKick).map(e => e.step)).toEqual([0, 4])
  })

  it('a modifier naming a lane the phrase does not have is ignored', () => {
    const events = oneBlock({ kick: 'K---k---' }, [{ kind: 'reverse', lane: 'gone' }, { kind: 'mute', lanes: ['gone'] }], [kickLane])
    expect(events.map(e => e.step)).toEqual([0, 4])
  })

  it('velocities stay in 1 to 127', () => {
    const events = oneBlock({ cym1: 'X--x' }, [{ kind: 'velocityRamp', lane: 'cym1', from: 0, to: 900 }], [cymLane])
    expect(events.every(e => e.velocity >= 1 && e.velocity <= 127)).toBe(true)
  })
})
