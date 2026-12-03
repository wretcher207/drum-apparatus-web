export type KitPiece =
  | 'KICK_R' | 'KICK_L'
  | 'SNARE' | 'SNARE_FLAM' | 'SNARE_RIM' | 'SNARE_GHOST'
  | 'TOM_1' | 'TOM_2' | 'TOM_3' | 'TOM_4'
  | 'HH_CLOSED_TIP' | 'HH_CLOSED_EDGE'
  | 'HH_OPEN_1' | 'HH_OPEN_2' | 'HH_OPEN_3' | 'HH_PEDAL'
  | 'RIDE_TIP' | 'RIDE_BELL' | 'RIDE_CRASH'
  | 'CRASH_L' | 'CRASH_R' | 'BIG_CRASH'
  | 'CHINA_L' | 'CHINA_R' | 'STACK'
  | 'SPLASH_L' | 'SPLASH_R' | 'BELL'

export type KitGroup = 'KICKS' | 'SNARES' | 'TOMS' | 'HI_HATS' | 'RIDES' | 'CRASHES' | 'EFFECTS'
export type Articulation = 'hard' | 'soft' | 'ghost' | 'flam' | 'normal'

export interface StepEvent {
  step: number
  piece: KitPiece
  velocity: number
  articulation: Articulation
}

export interface NoteEvent {
  pitch: number
  velocity: number
  startBeat: number
  duration: number
}

export interface Groove {
  name: string
  category: string
  steps: StepEvent[]
  kickNotation?: string
  snareNotation?: string
  cymbalNotation?: string
  cymbalPiece?: KitPiece
  phrase?: Phrase              // when set, the generator compiles it and ignores notation strings and steps
  suppressPowerHand?: boolean  // set by the builder when a cymbal lane has hits
}

export type LaneKind = 'kick' | 'snare' | 'cymbal' | 'tom' | 'aux'

export interface Lane {
  id: string              // unique in the phrase: 'kick', 'snare', 'cym1', 'cym2', ...
  kind: LaneKind          // decides the template characters
  follow: 'phrase' | 'bar'
  piece?: KitPiece        // cymbal and aux lanes only, e.g. RIDE_TIP, CHINA_R, HH_PEDAL
  barNotation?: string    // used when follow === 'bar'
  muted: boolean
}

export interface BlockType {
  id: string              // 'A', 'B', ... in order of first appearance, then 'AA', 'AB', ... after 'Z'
  length: number          // steps (16ths), 1 to 32
  templates: Record<string, string>  // keyed by Lane.id; each string is exactly `length` chars
  modifiers: BlockModifier[]         // apply to every instance of this type
}

export interface BlockInstance {
  type: string                  // BlockType id
  modifiers?: BlockModifier[]   // apply to this slot only
}

// Every `lane` / `lanes` value below is a Lane.id.
export type BlockModifier =
  | { kind: 'accentFirst'; lanes: string[] }
  | { kind: 'velocityRamp'; lane: string; from: number; to: number }  // percent of the template velocity
  | { kind: 'rotate'; lane: string | 'all'; by: number }
  | { kind: 'reverse'; lane: string | 'all' }
  | { kind: 'density'; lane: string; amount: number }   // -100 to 100
  | { kind: 'ghostFill'; probability: number }          // 0 to 100
  | { kind: 'flamFirst' }
  | { kind: 'crashOnStart'; piece: KitPiece }
  | { kind: 'mute'; lanes: string[] }

export interface Phrase {
  version: 1
  name: string
  sequence: BlockInstance[]   // play order, repeats allowed
  blocks: Record<string, BlockType>
  lanes: Lane[]
  resetEvery: number | 'loop'   // bars; 1 = restart every bar
  seed: number
  source?: string         // short form it came from, e.g. 3+3+5+5
}

export type MidiMap = Record<KitPiece, number>

export interface MidiMapPreset {
  name: string
  map: MidiMap
}

export interface TimeSignature {
  name: string
  steps: number
}

export interface Subdivision {
  name: string
  steps: number[]
}

export interface PowerHandOption {
  name: string
  piece: KitPiece
  variance: KitPiece[] | null
  varianceLabel: string | null
}

export type VelocityMode = 0 | 1 | 2

export interface FillConfig {
  enabled: boolean
  velocity: number
  toms: KitPiece[]
  direction: 'descending' | 'ascending' | 'alternating'
  length: 2 | 4 | 8
  crash: KitPiece | null
}

export interface DynamicsConfig {
  humanize: number
  pushPull: number
  velocityMode: VelocityMode
  leftFootStrength: number
}

export interface PowerHandConfig {
  instrument: KitPiece
  subdivision: string
  velocity: number
  varianceAmount: number
}

export interface OverlayConfig {
  kick: string   // notation: adds extra kick hits on top of base groove
  snare: string  // notation: adds extra snare hits on top of base groove
}

export interface ConfiguratorState {
  pattern: Groove
  midiMap: { presetName: string; map: MidiMap }
  timeSignature: TimeSignature
  bpm: number
  loopLength: number
  powerHand: PowerHandConfig
  overlay: OverlayConfig
  dynamics: DynamicsConfig
  fill: FillConfig
}

export interface SessionItem {
  id: string
  label: string
  config: ConfiguratorState
}
