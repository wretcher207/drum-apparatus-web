import { describe, it, expect } from 'vitest'
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { layoutBlocks, phraseFromShortForm } from '../src/lib/phrase'
import type { Phrase } from '../src/lib/types'

// Shared with reaper-daemon: its Python `counting.expand` is tested against a
// copy of this same file, so the two layouts cannot drift apart.
// Regenerate with UPDATE_VECTORS=1, then copy the file across.
const FIXTURE = fileURLToPath(new URL('./fixtures/counting-vectors.json', import.meta.url))

const SHORT_FORMS = ['3+3+5+5', '3+3+3+3+4', '(3+3+2)x2', '7+7+2', '3+3+3+3+3', '5+5+5+5+3']
const RESETS: Phrase['resetEvery'][] = [1, 2, 4, 'loop']

function build() {
  const cases = []
  for (const shortForm of SHORT_FORMS)
    for (const stepsInBar of [12, 14, 16, 20])
      for (const bars of [1, 2, 4])
        for (const reset of RESETS) {
          const phrase = { ...phraseFromShortForm(shortForm), resetEvery: reset }
          const blocks = layoutBlocks(phrase, stepsInBar, bars).map(s => [s.start, s.played])
          cases.push({ shortForm, stepsInBar, bars, reset, blocks })
        }
  return { version: 1, cases }
}

describe('counting vectors', () => {
  it('layoutBlocks matches the fixture shared with reaper-daemon', () => {
    const built = build()
    if (process.env.UPDATE_VECTORS) writeFileSync(FIXTURE, JSON.stringify(built))
    expect(built).toEqual(JSON.parse(readFileSync(FIXTURE, 'utf-8')))
    expect(built.cases).toHaveLength(288)
  })
})
