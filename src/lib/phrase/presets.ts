import type { Phrase } from '../types'
import { phraseFromShortForm } from './notation'

// Kick rides the blocks, snare on 2 and 4, cymbal on 8ths.
// 16-step phrases restart every bar; the 15 and 23 run across the bar line.
function preset(shortForm: string, resetEvery: Phrase['resetEvery']): Phrase {
  return { ...phraseFromShortForm(shortForm), resetEvery }
}

export const PHRASE_PRESETS: Phrase[] = [
  preset('3+3+5+5', 1),
  preset('3+3+3+3+4', 1),
  preset('(3+3+2)x2', 1),
  preset('7+7+2', 1),
  preset('3+3+3+3+3', 'loop'),
  preset('5+5+5+5+3', 'loop'),
]
