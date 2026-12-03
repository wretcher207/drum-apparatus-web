import { describe, it, expect } from 'vitest'
import { compilePhrase, phraseFromShortForm } from '../src/lib/phrase'
import type { KitPiece, Lane, Phrase, StepEvent } from '../src/lib/types'

const kickLane: Lane = { id: 'kick', kind: 'kick', follow: 'phrase', muted: false }

// Kick lane only, so each test adds exactly the lanes it is about
function phrase(text: string, overrides: Partial<Phrase> = {}): Phrase {
  return { ...phraseFromShortForm(text), lanes: [kickLane], ...overrides }
}

const isKick = (e: StepEvent) => e.piece === 'KICK_R' || e.piece === 'KICK_L'
const stepsOf = (events: StepEvent[], ...pieces: KitPiece[]) =>
  events.filter(e => pieces.includes(e.piece)).map(e => e.step)

describe('compilePhrase', () => {
  it('A: 3+3+5+5 puts a kick on each block start, feet by step parity', () => {
    const { steps, spanSteps, blockStarts } = compilePhrase(phrase('3+3+5+5', { resetEvery: 1 }), 16, 1)
    expect(spanSteps).toBe(16)
    expect(blockStarts).toEqual([0, 3, 6, 11])
    expect(steps.filter(isKick).map(e => [e.step, e.piece])).toEqual([
      [0, 'KICK_R'], [3, 'KICK_L'], [6, 'KICK_R'], [11, 'KICK_L'],
    ])
  })

  it('B: a 15-step phrase runs across bar lines for the whole loop', () => {
    const { steps, spanSteps, realignBars } = compilePhrase(phrase('3+3+3+3+3', { resetEvery: 'loop' }), 16, 4)
    const kicks = steps.filter(isKick).map(e => e.step)
    expect(spanSteps).toBe(64)
    expect(kicks).toEqual(Array.from({ length: 22 }, (_, i) => i * 3))
    expect(kicks.filter(s => s >= 16 && s < 32).map(s => s - 16)).toEqual([2, 5, 8, 11, 14])
    expect(realignBars).toBe(15)
  })

  it('C: reset every bar restarts the phrase and truncates the last block', () => {
    const { steps } = compilePhrase(phrase('3+3+3+3+3', { resetEvery: 1 }), 16, 2)
    const kicks = steps.filter(isKick).map(e => e.step)
    expect(kicks).toEqual([0, 3, 6, 9, 12, 15, 16, 19, 22, 25, 28, 31])
  })

  it('reset every 2 bars restarts on bar 3', () => {
    const { blockStarts } = compilePhrase(phrase('5+5+5+5+3', { resetEvery: 2 }), 16, 4)
    expect(blockStarts).toContain(32)
    expect(blockStarts.filter(s => s < 32)).toEqual([0, 5, 10, 15, 20, 23, 28])
  })

  it('D: a snare bar lane stays on 2 and 4 whatever the phrase does', () => {
    const snare: Lane = { id: 'snare', kind: 'snare', follow: 'bar', barNotation: '----S-------S---', muted: false }
    const { steps } = compilePhrase(phrase('3+3+3+3+3', { lanes: [kickLane, snare] }), 16, 4)
    expect(stepsOf(steps, 'SNARE')).toEqual([4, 12, 20, 28, 36, 44, 52, 60])
  })

  it('bar lanes wrap by string length: short repeats inside the bar, long runs across bars', () => {
    const short: Lane = { id: 'cym1', kind: 'cymbal', follow: 'bar', piece: 'HH_CLOSED_TIP', barNotation: 'X---', muted: false }
    const long: Lane = { id: 'aux1', kind: 'aux', follow: 'bar', piece: 'CHINA_R', barNotation: 'X' + '-'.repeat(23), muted: false }
    const sparse: Lane = { id: 'snare', kind: 'snare', follow: 'bar', barNotation: '----S-----------', muted: false }
    const { steps } = compilePhrase(phrase('4', { lanes: [short, long, sparse] }), 16, 3)
    expect(stepsOf(steps, 'HH_CLOSED_TIP')).toEqual([0, 4, 8, 12, 16, 20, 24, 28, 32, 36, 40, 44])
    expect(stepsOf(steps, 'CHINA_R')).toEqual([0, 24])
    expect(stepsOf(steps, 'SNARE')).toEqual([4, 20, 36])
  })

  it('E: same phrase and seed compile identically; without random modifiers the seed changes nothing', () => {
    const p = phrase('3+3+5+5')
    p.lanes = [kickLane, { id: 'snare', kind: 'snare', follow: 'phrase', muted: false }]
    p.blocks.B.templates.snare = '--g-S'
    expect(compilePhrase(p, 16, 4)).toEqual(compilePhrase(p, 16, 4))
    expect(compilePhrase({ ...p, seed: 99 }, 16, 4)).toEqual(compilePhrase(p, 16, 4))
  })

  it('T: two cymbal lanes compile both pieces, including on the same step', () => {
    const p = phrase('3+3+5+5', { resetEvery: 1 })
    p.lanes = [
      kickLane,
      { id: 'cym1', kind: 'cymbal', follow: 'phrase', piece: 'HH_CLOSED_TIP', muted: false },
      { id: 'cym2', kind: 'cymbal', follow: 'phrase', piece: 'CHINA_R', muted: false },
    ]
    p.blocks.A.templates = { cym1: 'X-x', cym2: 'X--' }
    const { steps } = compilePhrase(p, 16, 1)
    expect(stepsOf(steps, 'HH_CLOSED_TIP')).toEqual([0, 2, 3, 5])
    expect(stepsOf(steps, 'CHINA_R')).toEqual([0, 3])
  })

  it('a cymbal lane with no piece falls back to the ride', () => {
    const p = phrase('4')
    p.lanes = [{ id: 'cym1', kind: 'cymbal', follow: 'phrase', muted: false }]
    p.blocks.A.templates = { cym1: 'X---' }
    expect(stepsOf(compilePhrase(p, 16, 1).steps, 'RIDE_TIP')).toEqual([0, 4, 8, 12])
  })

  it('tom and snare characters map to their pieces', () => {
    const p = phrase('4', { resetEvery: 1 })
    p.lanes = [
      { id: 'snare', kind: 'snare', follow: 'phrase', muted: false },
      { id: 'tom', kind: 'tom', follow: 'bar', barNotation: '------------1234', muted: false },
    ]
    p.blocks.A.templates = { snare: 'Ssgf' }
    const bar = compilePhrase(p, 16, 1).steps
    expect(bar.filter(e => e.step < 4).map(e => [e.piece, e.velocity])).toEqual([
      ['SNARE', 127], ['SNARE', 110], ['SNARE_GHOST', 50], ['SNARE_FLAM', 115],
    ])
    expect(bar.filter(e => e.piece.startsWith('TOM')).map(e => [e.step, e.piece])).toEqual([
      [12, 'TOM_1'], [13, 'TOM_2'], [14, 'TOM_3'], [15, 'TOM_4'],
    ])
  })

  it('same piece on the same step keeps the higher velocity', () => {
    const p = phrase('4', { resetEvery: 1 })
    p.lanes = [
      { id: 'cym1', kind: 'cymbal', follow: 'phrase', piece: 'RIDE_TIP', muted: false },
      { id: 'cym2', kind: 'cymbal', follow: 'bar', piece: 'RIDE_TIP', barNotation: 'X---------------', muted: false },
    ]
    p.blocks.A.templates = { cym1: 'x---' }
    const first = compilePhrase(p, 16, 1).steps.filter(e => e.step === 0)
    expect(first).toHaveLength(1)
    expect(first[0].velocity).toBe(100)
  })

  it('muted lanes and empty sequences produce nothing', () => {
    expect(compilePhrase(phrase('3+3', { lanes: [{ ...kickLane, muted: true }] }), 16, 1).steps).toEqual([])
    expect(compilePhrase(phrase('3+3', { sequence: [] }), 16, 1).steps).toEqual([])
  })

  it('works in 7/8 (14 steps)', () => {
    const { steps, spanSteps } = compilePhrase(phrase('7+7', { resetEvery: 1 }), 14, 2)
    expect(spanSteps).toBe(28)
    expect(steps.filter(isKick).map(e => e.step)).toEqual([0, 7, 14, 21])
  })
})
