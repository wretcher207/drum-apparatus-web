import type { Phrase, StepEvent } from '../types'
import { compilePhrase, layoutBlocks } from './compiler'
import { phraseToShortForm } from './notation'

// A phrase written out for other tools (the REAPER drum engine reads it).
// `hits` is the compiled result, so a reader needs no copy of the modifiers.
export interface PhraseFile {
  format: 'drum-apparatus-phrase'
  version: 1
  name: string
  shortForm: string
  stepsInBar: number
  bars: number
  reset: number | 'loop'
  blocks: { start: number; length: number; type: string }[]
  hits: StepEvent[]
  phrase: Phrase
}

export function phraseFile(phrase: Phrase, stepsInBar: number, loopLength: number): PhraseFile {
  return {
    format: 'drum-apparatus-phrase',
    version: 1,
    name: phrase.name,
    shortForm: phraseToShortForm(phrase),
    stepsInBar,
    bars: loopLength,
    reset: phrase.resetEvery,
    blocks: layoutBlocks(phrase, stepsInBar, loopLength).map(s => ({ start: s.start, length: s.played, type: s.type })),
    hits: compilePhrase(phrase, stepsInBar, loopLength).steps,
    phrase: structuredClone(phrase),
  }
}
