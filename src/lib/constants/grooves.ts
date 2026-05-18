import type { KitPiece } from '../types'

export interface PresetGroove {
  name: string
  kick: string
  snare: string
  cymbal?: string
  cymbalPiece?: KitPiece
}
export interface GrooveCategory { category: string; grooves: PresetGroove[] }

export const GROOVE_LIBRARY: GrooveCategory[] = [
  { category: 'THALL', grooves: [
    { name: 'The Lurch (Displaced)', kick: '-K--K---K-K--K--', snare: '----S-------S---', cymbal: 'X---X---X---X---', cymbalPiece: 'RIDE_BELL' },
    { name: 'Stutter Stabs',         kick: 'KK-K---KK-K---K-', snare: '--------S-------', cymbal: 'XX-X---XX-X---X-', cymbalPiece: 'CHINA_R' },
    { name: 'Half-Time Dread',       kick: 'K---------------', snare: '--------S-------', cymbal: 'X---X---X---X---', cymbalPiece: 'RIDE_TIP' },
    { name: 'Foundational 4/4',      kick: 'K---K---K---K---', snare: '----S-------S---', cymbal: 'X-X-X-X-X-X-X-X-', cymbalPiece: 'HH_CLOSED_TIP' },
  ]},
  { category: 'DJENT', grooves: [
    { name: 'Displaced Kick Grid', kick: 'K--K-K----K-K---', snare: '----S-------S---', cymbal: 'X-X-X-X-X-X-X-X-', cymbalPiece: 'HH_CLOSED_TIP' },
    { name: '3-Against-4 Pattern', kick: 'K--K--K--K--K--K', snare: '----S-------S---', cymbal: 'X-X-X-X-X-X-X-X-', cymbalPiece: 'RIDE_TIP' },
    { name: 'Meshuggah Cycle',     kick: 'K--K-K-K--K-K-K-', snare: '----S-------S---', cymbal: 'X--X-X-X--X-X-X-', cymbalPiece: 'RIDE_BELL' },
  ]},
  { category: 'DEATH METAL', grooves: [
    { name: 'Standard 16th Stream', kick: 'KKKKKKKKKKKKKKKK', snare: '----S-------S---', cymbal: 'X-X-X-X-X-X-X-X-', cymbalPiece: 'RIDE_TIP' },
    { name: 'The Gallop',           kick: 'K-kkK-kkK-kkK-kk', snare: '----S-------S---', cymbal: 'X---X---X---X---', cymbalPiece: 'RIDE_BELL' },
    { name: 'Tech Death Pulse',     kick: 'K-K-K-K-KKKKKKKK', snare: '----S-------S---', cymbal: 'X-X-X-X-X-X-X-X-', cymbalPiece: 'RIDE_TIP' },
    { name: 'Hammer Blast',         kick: 'KKKKKKKKKKKKKKKK', snare: 'S-S-S-S-S-S-S-S-', cymbal: 'X---X---X---X---', cymbalPiece: 'CHINA_R' },
  ]},
  { category: 'SLAM DEATH', grooves: [
    { name: 'Slam Breakdown (Lurch)', kick: 'K-k-K--k-K-k-K--', snare: '--------S-------', cymbal: 'X---X---X---X---', cymbalPiece: 'CHINA_R' },
    { name: 'Bomb Blast',             kick: 'KKKKKKKKKKKKKKKK', snare: 'S---S---S---S---', cymbal: 'X---X---X---X---', cymbalPiece: 'CHINA_R' },
    { name: 'Stuttered Double Kick',  kick: 'KK-K---KK-K---K-', snare: '----S-------S---', cymbal: 'X-X-X-X-X-X-X-X-', cymbalPiece: 'RIDE_BELL' },
    { name: 'Half-Time Crushing',     kick: 'K---K-K-----K---', snare: '--------S-------', cymbal: 'X---X---X---X---', cymbalPiece: 'CHINA_R' },
  ]},
  { category: 'BLACK METAL', grooves: [
    { name: 'Traditional Blast',         kick: 'KKKKKKKKKKKKKKKK', snare: 'S-S-S-S-S-S-S-S-', cymbal: '-X-X-X-X-X-X-X-X', cymbalPiece: 'HH_OPEN_1' },
    { name: 'Norsecore (Primitive)',     kick: 'K-------K-------', snare: '----S-------S---', cymbal: 'X-X-X-X-X-X-X-X-', cymbalPiece: 'RIDE_TIP' },
    { name: "D-Beat (Black 'n' Roll)",   kick: 'K---K-K---K-K---', snare: '----S-------S---', cymbal: 'X-X-X-X-X-X-X-X-', cymbalPiece: 'RIDE_TIP' },
  ]},
  { category: 'GRINDCORE', grooves: [
    { name: 'Traditional Blast',     kick: 'KKKKKKKKKKKKKKKK', snare: 'S-S-S-S-S-S-S-S-', cymbal: '-X-X-X-X-X-X-X-X', cymbalPiece: 'HH_OPEN_1' },
    { name: 'Hammer Blast (Unison)', kick: 'KKKKKKKKKKKKKKKK', snare: 'SSSSSSSSSSSSSSSS', cymbal: 'X---X---X---X---', cymbalPiece: 'CHINA_R' },
    { name: 'Push Blast (Fotball)',  kick: 'KKKKKKKKKKKKKKKK', snare: '-S-S-S-S-S-S-S-S', cymbal: 'X-X-X-X-X-X-X-X-', cymbalPiece: 'HH_OPEN_1' },
    { name: 'Slam Grind Breakdown',  kick: 'K-K-k-K---K-k---', snare: '--------S-------', cymbal: 'X-X-X-X---X-X---', cymbalPiece: 'CHINA_R' },
  ]},
  { category: 'METALCORE', grooves: [
    { name: 'Metalcore Verse',        kick: 'K-K---K-K---K-K-', snare: '----S-------S---', cymbal: 'X-X-X-X-X-X-X-X-', cymbalPiece: 'HH_CLOSED_TIP' },
    { name: 'D-Beat (Hardcore)',      kick: 'K---K-K---K-K---', snare: '----S-------S---', cymbal: 'X-X-X-X-X-X-X-X-', cymbalPiece: 'HH_CLOSED_TIP' },
    { name: 'Half-Time Breakdown',    kick: 'K-------K-K-----', snare: '--------S-------', cymbal: 'X-------X-X-----', cymbalPiece: 'CHINA_R' },
    { name: 'Gallop Kick Transition', kick: 'K-kkK---K-kkK---', snare: '----S-------S---', cymbal: 'X---X---X---X---', cymbalPiece: 'RIDE_TIP' },
  ]},
  { category: 'DOOM & SLUDGE', grooves: [
    { name: 'Standard Half-Time', kick: 'K-------K-------', snare: '--------S-------', cymbal: 'X-X-X-X-X-X-X-X-', cymbalPiece: 'RIDE_TIP' },
    { name: 'Funeral Crawl',      kick: 'K---------------', snare: '----------------', cymbal: 'X---------------', cymbalPiece: 'CRASH_R' },
    { name: 'Sludge Pound',       kick: 'K---K-K-----K---', snare: '----S-------S---', cymbal: 'X-X-X-X-X-X-X-X-', cymbalPiece: 'RIDE_TIP' },
  ]},
  { category: 'PROGRESSIVE METAL', grooves: [
    { name: 'Prog Half-Time',       kick: 'K-------K-k-----', snare: '--------S-------', cymbal: 'X-X-X-X-X-X-X-X-', cymbalPiece: 'RIDE_TIP' },
    { name: 'Linear Precision',     kick: 'K---k---S---k---', snare: '----------------', cymbal: 'XXXXXXXXXXXXXXXX', cymbalPiece: 'HH_CLOSED_TIP' },
    { name: '7/8 Grouping (2+2+3)', kick: 'K---K---K-----', snare: '----S---------', cymbal: 'X-X-X-X-X-X-X-', cymbalPiece: 'RIDE_TIP' },
    { name: '5/4 Shift',            kick: 'K---K---K---K---K---', snare: '----S-------S-------', cymbal: 'X-X-X-X-X-X-X-X-X-X-', cymbalPiece: 'RIDE_TIP' },
  ]},
  { category: 'ROCK', grooves: [
    { name: 'Basic Rock Beat',  kick: 'K-------K-------', snare: '----S-------S---', cymbal: 'X-X-X-X-X-X-X-X-', cymbalPiece: 'HH_CLOSED_TIP' },
    { name: 'Kick Syncopation', kick: 'K--K----K-------', snare: '----S-------S---', cymbal: 'X-X-X-X-X-X-X-X-', cymbalPiece: 'HH_CLOSED_TIP' },
    { name: '16th Note Kick',   kick: 'K--KK---K--K----', snare: '----S-------S---', cymbal: 'XXXXXXXXXXXXXXXX', cymbalPiece: 'HH_CLOSED_TIP' },
  ]},
  { category: 'THRASH METAL', grooves: [
    { name: 'Skank Beat (Polka)', kick: 'K---K---K---K---', snare: '--S---S---S---S-', cymbal: 'X-X-X-X-X-X-X-X-', cymbalPiece: 'HH_OPEN_1' },
    { name: 'Thrash Gallop',      kick: 'K-kkK-kkK-kkK-kk', snare: '----S-------S---', cymbal: 'X---X---X---X---', cymbalPiece: 'RIDE_BELL' },
    { name: 'D-Beat Driving',     kick: 'K--kK-k-K--kK-k-', snare: '----S-------S---', cymbal: 'X-X-X-X-X-X-X-X-', cymbalPiece: 'RIDE_TIP' },
  ]},
  { category: 'BREAKDOWNS', grooves: [
    { name: 'The Pit Opener',    kick: 'K-------K-------', snare: '--------S-------', cymbal: 'X-------X-------', cymbalPiece: 'CHINA_R' },
    { name: 'Wall of Groove',    kick: 'K---k---K---k---', snare: '--------S-------', cymbal: 'X-------X-------', cymbalPiece: 'CHINA_R' },
    { name: 'Stutter Breakdown', kick: 'K-K---K-K-K---K-', snare: '--------S-------', cymbal: 'X-X---X-X-X---X-', cymbalPiece: 'CHINA_R' },
    { name: 'The Silence Drop',  kick: '----------------', snare: '----------------', cymbal: '----------------', cymbalPiece: 'HH_CLOSED_TIP' },
  ]},
]
