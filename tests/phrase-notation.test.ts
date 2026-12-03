import { describe, it, expect } from 'vitest'
import {
  phraseFromShortForm, phraseToShortForm, parseShortForm, blockLabel, PhraseSyntaxError, PHRASE_PRESETS,
} from '../src/lib/phrase'

function shape(text: string) {
  const p = phraseFromShortForm(text)
  return {
    types: Object.values(p.blocks).map(b => `${b.id}=${b.length}`).join(' '),
    sequence: p.sequence.map(i => i.type).join(' '),
    steps: p.sequence.reduce((n, i) => n + p.blocks[i.type].length, 0),
  }
}

function errorIndex(text: string): number {
  try {
    parseShortForm(text)
  } catch (e) {
    expect(e).toBeInstanceOf(PhraseSyntaxError)
    return (e as PhraseSyntaxError).index
  }
  throw new Error(`"${text}" should not parse`)
}

describe('short-form notation', () => {
  it('expands the spec table', () => {
    expect(shape('3+3+5+5')).toEqual({ types: 'A=3 B=5', sequence: 'A A B B', steps: 16 })
    expect(shape('3+3+3+3+4')).toEqual({ types: 'A=3 B=4', sequence: 'A A A A B', steps: 16 })
    expect(shape('(3+3+2)x2')).toEqual({ types: 'A=3 B=2', sequence: 'A A B A A B', steps: 16 })
    expect(shape('7+7+2')).toEqual({ types: 'A=7 B=2', sequence: 'A A B', steps: 16 })
    expect(shape('3+3+3+3+3')).toEqual({ types: 'A=3', sequence: 'A A A A A', steps: 15 })
    expect(shape('5+5+5+5+3')).toEqual({ types: 'A=5 B=3', sequence: 'A A A A B', steps: 23 })
  })

  it('I: canonical output expands repeats', () => {
    expect(phraseToShortForm(phraseFromShortForm('(3+3+2)x2'))).toBe('3+3+2+3+3+2')
  })

  it('J: errors report the character index', () => {
    expect(errorIndex('3+0')).toBe(2)
    expect(errorIndex('3+33')).toBe(2)
    expect(errorIndex('3++5')).toBe(2)
    expect(errorIndex('(3+3')).toBe(4)
  })

  it('rejects empty input, stray characters and bad repeats', () => {
    expect(errorIndex('')).toBe(0)
    expect(errorIndex('3+5)')).toBe(3)
    expect(errorIndex('(3+3)x1')).toBe(6)
    expect(errorIndex('(3+3)x17')).toBe(6)
  })

  it('caps the phrase at 256 steps', () => {
    expect(parseShortForm('(32+32+32+32)x2')).toHaveLength(8)
    expect(() => parseShortForm('((32+32+32+32)x2)x2')).toThrow(PhraseSyntaxError)
  })

  it('allows spaces and nested groups', () => {
    expect(parseShortForm(' 3 + ( 2 + (1+1)x2 ) x 2 ')).toEqual([3, 2, 1, 1, 1, 1, 2, 1, 1, 1, 1])
  })

  it('labels block types past Z', () => {
    expect([0, 1, 25, 26, 27, 52].map(blockLabel)).toEqual(['A', 'B', 'Z', 'AA', 'AB', 'BA'])
  })

  it('ships six presets: 16-step ones reset every bar, 15 and 23 run the loop', () => {
    expect(PHRASE_PRESETS.map(p => [phraseToShortForm(p), p.resetEvery])).toEqual([
      ['3+3+5+5', 1],
      ['3+3+3+3+4', 1],
      ['3+3+2+3+3+2', 1],
      ['7+7+2', 1],
      ['3+3+3+3+3', 'loop'],
      ['5+5+5+5+3', 'loop'],
    ])
  })
})
