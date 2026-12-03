import type { BlockType, Lane, Phrase } from '../types'

// Short form for counting blocks:
//   phrase := group ('+' group)*
//   group  := int | '(' phrase ')' ('x' int)?
//   int    := 1 to 32

export const MAX_BLOCK_LENGTH = 32
export const MAX_PHRASE_STEPS = 256
const MIN_REPEAT = 2
const MAX_REPEAT = 16

export class PhraseSyntaxError extends Error {
  index: number
  constructor(message: string, index: number) {
    super(`${message} (at character ${index})`)
    this.name = 'PhraseSyntaxError'
    this.index = index
  }
}

// Returns the block lengths in play order, repeats expanded.
export function parseShortForm(text: string): number[] {
  let pos = 0

  const skipSpaces = () => { while (text[pos] === ' ') pos++ }

  function readInt(min: number, max: number, what: string): number {
    skipSpaces()
    const start = pos
    while (pos < text.length && text[pos] >= '0' && text[pos] <= '9') pos++
    if (pos === start) throw new PhraseSyntaxError(`Expected ${what}`, start)
    const value = Number(text.slice(start, pos))
    if (value < min || value > max) {
      throw new PhraseSyntaxError(`${what[0].toUpperCase()}${what.slice(1)} must be ${min} to ${max}`, start)
    }
    return value
  }

  function readGroup(): number[] {
    skipSpaces()
    if (text[pos] !== '(') return [readInt(1, MAX_BLOCK_LENGTH, 'a block length')]
    pos++
    const inner = readPhrase()
    skipSpaces()
    if (text[pos] !== ')') throw new PhraseSyntaxError('Missing closing bracket', pos)
    pos++
    skipSpaces()
    if (text[pos] !== 'x' && text[pos] !== 'X') return inner
    pos++
    const times = readInt(MIN_REPEAT, MAX_REPEAT, 'a repeat count')
    const out: number[] = []
    for (let i = 0; i < times; i++) out.push(...inner)
    return out
  }

  function readPhrase(): number[] {
    const out = readGroup()
    skipSpaces()
    while (text[pos] === '+') {
      pos++
      out.push(...readGroup())
      skipSpaces()
    }
    return out
  }

  const lengths = readPhrase()
  if (pos < text.length) throw new PhraseSyntaxError(`Unexpected "${text[pos]}"`, pos)
  const total = lengths.reduce((a, b) => a + b, 0)
  if (total > MAX_PHRASE_STEPS) {
    throw new PhraseSyntaxError(`Phrase is ${total} steps, the limit is ${MAX_PHRASE_STEPS}`, 0)
  }
  return lengths
}

// 0 -> 'A', 25 -> 'Z', 26 -> 'AA', 27 -> 'AB', ...
export function blockLabel(index: number): string {
  let label = ''
  let n = index
  do {
    label = String.fromCharCode(65 + (n % 26)) + label
    n = Math.floor(n / 26) - 1
  } while (n >= 0)
  return label
}

// A new phrase: the kick rides the blocks, snare and cymbal stay on the bar.
export function defaultLanes(): Lane[] {
  return [
    { id: 'kick', kind: 'kick', follow: 'phrase', muted: false },
    { id: 'snare', kind: 'snare', follow: 'bar', barNotation: '----S-------S---', muted: false },
    { id: 'cym1', kind: 'cymbal', follow: 'bar', barNotation: 'X-X-X-X-X-X-X-X-', muted: false },
  ]
}

// Blocks of the same length share a block type, labeled in order of first appearance.
export function phraseFromShortForm(text: string): Phrase {
  const lengths = parseShortForm(text)
  const blocks: Record<string, BlockType> = {}
  const idByLength = new Map<number, string>()
  const sequence = lengths.map(length => {
    let id = idByLength.get(length)
    if (id === undefined) {
      id = blockLabel(idByLength.size)
      idByLength.set(length, id)
      blocks[id] = { id, length, templates: {}, modifiers: [] }
    }
    return { type: id }
  })
  const source = lengths.join('+')
  return {
    version: 1,
    name: source,
    sequence,
    blocks,
    lanes: defaultLanes(),
    resetEvery: 'loop',
    seed: 1,
    source,
  }
}

// Block lengths only. Lane parts, modifiers and forked types live in the Phrase.
export function phraseToShortForm(phrase: Phrase): string {
  return phrase.sequence
    .map(instance => phrase.blocks[instance.type]?.length)
    .filter((n): n is number => n !== undefined)
    .join('+')
}
