import { describe, it, expect } from 'vitest'
import { PHRASE_PRESETS, compilePhrase, phraseFile } from '../src/lib/phrase'

describe('phrase file', () => {
  const file = phraseFile(PHRASE_PRESETS[0], 16, 2)  // 3+3+5+5, every bar

  it('names its format and version', () => {
    expect(file).toMatchObject({ format: 'drum-apparatus-phrase', version: 1, shortForm: '3+3+5+5', stepsInBar: 16, bars: 2, reset: 1 })
  })

  it('lists every block on the loop', () => {
    expect(file.blocks).toEqual([
      { start: 0, length: 3, type: 'A' }, { start: 3, length: 3, type: 'A' },
      { start: 6, length: 5, type: 'B' }, { start: 11, length: 5, type: 'B' },
      { start: 16, length: 3, type: 'A' }, { start: 19, length: 3, type: 'A' },
      { start: 22, length: 5, type: 'B' }, { start: 27, length: 5, type: 'B' },
    ])
  })

  it('holds the compiled hits, modifiers applied', () => {
    const phrase = structuredClone(PHRASE_PRESETS[0])
    phrase.blocks.A.modifiers = [{ kind: 'mute', lanes: ['kick'] }]
    const hits = phraseFile(phrase, 16, 1).hits
    expect(hits).toEqual(compilePhrase(phrase, 16, 1).steps)
    expect(hits.filter(h => h.piece.startsWith('KICK')).map(h => h.step)).toEqual([6, 11])
  })

  it('survives JSON and carries its own copy of the phrase', () => {
    const back = JSON.parse(JSON.stringify(file))
    expect(back).toEqual(file)
    expect(file.phrase).toEqual(PHRASE_PRESETS[0])
    expect(file.phrase).not.toBe(PHRASE_PRESETS[0])
  })
})
