import type { KitPiece, Phrase } from '../../lib/types'
import { KIT_GROUPS, KIT_PIECE_LABELS } from '../../lib/constants/kit-pieces'

// Width of one step in the block strip and the lane grid (cell plus gap), in px
export const STEP_PX = 16

// Each block type gets its own tint, taken from the existing colour tokens
const TINTS = ['--slime', '--accent', '--danger', '--bone-muted', '--slime-soft', '--secondary']

export function tintOf(phrase: Phrase, typeId: string): string {
  const index = Math.max(0, Object.keys(phrase.blocks).indexOf(typeId))
  return `var(${TINTS[index % TINTS.length]})`
}

// Pieces a cymbal or aux lane can play
export const CYMBAL_PIECE_OPTIONS: { value: KitPiece; label: string }[] = KIT_GROUPS
  .filter(g => g.group === 'HI_HATS' || g.group === 'RIDES' || g.group === 'CRASHES' || g.group === 'EFFECTS')
  .flatMap(g => g.pieces)
  .map(piece => ({ value: piece, label: KIT_PIECE_LABELS[piece] }))

const LANE_NAME = { kick: 'Kick', snare: 'Snare', cymbal: 'Cymbal', tom: 'Toms', aux: 'Aux' } as const

// "Cymbal 2" when a phrase has several lanes of one kind, otherwise just "Cymbal"
export function laneLabel(phrase: Phrase, id: string): string {
  const lane = phrase.lanes.find(l => l.id === id)
  if (!lane) return id
  const same = phrase.lanes.filter(l => l.kind === lane.kind)
  return same.length > 1 ? `${LANE_NAME[lane.kind]} ${same.indexOf(lane) + 1}` : LANE_NAME[lane.kind]
}
