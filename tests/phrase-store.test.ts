import { describe, it, expect, beforeEach } from 'vitest'
import { get } from 'svelte/store'
import {
  phraseStore, loadIntoBuilder, setShortForm, nextChar, setTemplateChar, setTemplate, setBarChar, barIndex,
  addLane, removeLane, setLaneFollow, setBlockLength, makeUnique, selectBlock, addModifier, removeModifier,
  rerollSeed, readout, MAX_LANES,
} from '../src/lib/stores/phrase'
import { PHRASE_PRESETS, compilePhrase } from '../src/lib/phrase'

const state = () => get(phraseStore)
const phrase = () => state().phrase

describe('phrase builder store', () => {
  beforeEach(() => loadIntoBuilder(PHRASE_PRESETS[0]))

  it('typing a short form rebuilds the blocks and keeps parts for lengths that survive', () => {
    setTemplate('A', 'kick', 'K-k')
    setShortForm('3+3+3+3+3')
    expect(phrase().sequence.map(i => i.type).join('')).toBe('AAAAA')
    expect(phrase().blocks.A.templates.kick).toBe('K-k')
    expect(phrase().name).toBe('3+3+3+3+3')
    expect(state().error).toBeNull()
  })

  it('a bad short form reports the error and keeps the last good phrase', () => {
    setShortForm('3++5')
    expect(state().error).toContain('character 2')
    expect(state().text).toBe('3++5')
    expect(phrase().sequence).toHaveLength(4)
  })

  it('readout matches the spec wording', () => {
    expect(readout(16, 16, 1)).toBe('16 / 16 steps')
    expect(readout(15, 16, 15)).toBe('15 steps against 16, lines up again after 15 bars')
  })

  it('clicks toggle, remove, accent and ghost per lane kind; shift cycles', () => {
    expect(nextChar('kick', '-', 'ADD')).toBe('K')
    expect(nextChar('kick', 'K', 'ADD')).toBe('-')
    expect(nextChar('snare', 'S', 'REMOVE')).toBe('-')
    expect(nextChar('cymbal', 'x', 'ACCENT')).toBe('X')
    expect(nextChar('snare', '-', 'GHOST')).toBe('g')
    expect(nextChar('kick', '-', 'GHOST')).toBe('k')
    expect(['-', 'S', 's', 'g', 'f'].map(c => nextChar('snare', c, 'ADD', true))).toEqual(['S', 's', 'g', 'f', '-'])
    expect(nextChar('tom', '-', 'ADD')).toBe('1')
  })

  it('editing a phrase-lane cell edits the block type, so every instance changes', () => {
    setTemplateChar('B', 'kick', 2, 'k')
    expect(phrase().blocks.B.templates.kick).toBe('K-k--')
    const kicks = compilePhrase({ ...phrase(), resetEvery: 1 }, 16, 1).laneSteps.kick.map(e => e.step)
    expect(kicks).toEqual([0, 3, 6, 8, 11, 13])
  })

  it('Make unique forks the selected block so edits stop reaching the other one', () => {
    selectBlock(3)
    makeUnique()
    expect(phrase().sequence.map(i => i.type).join('')).toBe('AABC')
    setTemplateChar('C', 'kick', 2, 'k')
    expect(phrase().blocks.B.templates.kick).toBeUndefined()
    expect(phrase().blocks.C.templates.kick).toBe('K-k--')
    makeUnique()  // already the only C
    expect(Object.keys(phrase().blocks)).toEqual(['A', 'B', 'C'])
  })

  it('block length changes resize templates and the short form', () => {
    setTemplate('A', 'kick', 'K-k')
    setBlockLength('A', 4)
    expect(phrase().blocks.A.templates.kick).toBe('K-k-')
    expect(state().text).toBe('4+4+5+5')
    setBlockLength('A', 99)
    expect(phrase().blocks.A.length).toBe(32)
  })

  it('bar-lane cells edit the bar notation by the same wrap rule as the compiler', () => {
    expect(barIndex('X---', 21, 16)).toBe(1)
    expect(barIndex('X' + '-'.repeat(23), 25, 16)).toBe(1)
    setBarChar('snare', 16 + 8, 16, 'S')
    expect(phrase().lanes.find(l => l.id === 'snare')!.barNotation).toBe('----S---S---S---')
  })

  it('adds cymbal and aux lanes up to 12, removes only those kinds', () => {
    addLane('cymbal')
    addLane('aux')
    expect(phrase().lanes.map(l => l.id)).toEqual(['kick', 'snare', 'cym1', 'cym2', 'aux1'])
    expect(phrase().lanes[3]).toMatchObject({ kind: 'cymbal', piece: 'CHINA_R', follow: 'phrase' })
    removeLane('kick')
    removeLane('cym2')
    expect(phrase().lanes.map(l => l.id)).toEqual(['kick', 'snare', 'cym1', 'aux1'])
    for (let i = 0; i < 20; i++) addLane('cymbal')
    expect(phrase().lanes).toHaveLength(MAX_LANES)
  })

  it('switching a lane to BAR gives it an empty bar to edit', () => {
    setLaneFollow('kick', 'bar', 14)
    expect(phrase().lanes[0]).toMatchObject({ follow: 'bar', barNotation: '-'.repeat(14) })
  })

  it('modifiers go on the block type or on the selected block only', () => {
    selectBlock(3)
    addModifier('type', { kind: 'flamFirst' })
    addModifier('instance', { kind: 'reverse', lane: 'all' })
    expect(phrase().blocks.B.modifiers).toEqual([{ kind: 'flamFirst' }])
    expect(phrase().sequence[3].modifiers).toEqual([{ kind: 'reverse', lane: 'all' }])
    expect(phrase().sequence[2].modifiers).toBeUndefined()
    removeModifier('instance', 0)
    expect(phrase().sequence[3].modifiers).toEqual([])
  })

  it('reroll changes the seed', () => {
    const before = phrase().seed
    rerollSeed()
    expect(phrase().seed).not.toBe(before)
  })
})
