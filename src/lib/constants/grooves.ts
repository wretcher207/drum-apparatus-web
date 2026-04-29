import type { SubdivisionClass } from '../types'

export interface PresetGroove {
  name: string
  kick: string
  snare: string
  subdivisionClass?: SubdivisionClass
  orbCoord?: { x: number; y: number }
  feelTags?: string[]
  bpm?: number
}
export interface GrooveCategory { category: string; grooves: PresetGroove[] }

export const GROOVE_LIBRARY: GrooveCategory[] = [
  { category: 'THALL', grooves: [
    { name: 'The Lurch (Displaced)', kick: '-K--K---K-K--K--', snare: '----S-------S---', subdivisionClass: 'straight-16' },
    { name: 'Stutter Stabs', kick: 'KK-K---KK-K---K-', snare: '--------S-------', subdivisionClass: 'straight-16' },
    { name: 'Half-Time Dread', kick: 'K---------------', snare: '--------S-------', subdivisionClass: 'straight-8' },
    {
      name: 'Foundational 4/4',
      kick: 'K---K---K---K---',
      snare: '----S-------S---',
      subdivisionClass: 'straight-16',
      orbCoord: { x: 0.42, y: 0.48 },
      feelTags: ['driving', 'tight', 'classic'],
      bpm: 145,
    },
  ]},
  { category: 'DJENT', grooves: [
    {
      name: 'Displaced Kick Grid',
      kick: 'K--K-K----K-K---',
      snare: '----S-------S---',
      subdivisionClass: 'straight-16',
      orbCoord: { x: 0.55, y: 0.52 },
      feelTags: ['syncopated', 'groove', 'heavy'],
      bpm: 155,
    },
    { name: '3-Against-4 Pattern', kick: 'K--K--K--K--K--K', snare: '----S-------S---', subdivisionClass: 'straight-16' },
    {
      name: 'Meshuggah Cycle',
      kick: 'K--K-K-K--K-K-K-',
      snare: '----S-------S---',
      subdivisionClass: 'straight-16',
      orbCoord: { x: 0.5, y: 0.8 },
      feelTags: ['polyrhythmic', 'dense', 'mechanical'],
      bpm: 165,
    },
  ]},
  { category: 'DEATH METAL', grooves: [
    {
      name: 'Standard 16th Stream',
      kick: 'KKKKKKKKKKKKKKKK',
      snare: '----S-------S---',
      subdivisionClass: 'straight-16',
      orbCoord: { x: 0.55, y: 0.88 },
      feelTags: ['relentless', 'dense', 'brutal'],
      bpm: 200,
    },
    { name: 'The Gallop', kick: 'K-kkK-kkK-kkK-kk', snare: '----S-------S---', subdivisionClass: 'straight-16' },
    {
      name: 'Tech Death Pulse',
      kick: 'K-K-K-K-KKKKKKKK',
      snare: '----S-------S---',
      subdivisionClass: 'straight-16',
      orbCoord: { x: 0.78, y: 0.58 },
      feelTags: ['technical', 'fast', 'complex'],
      bpm: 190,
    },
    {
      name: 'Hammer Blast',
      kick: 'KKKKKKKKKKKKKKKK',
      snare: 'S-S-S-S-S-S-S-S-',
      subdivisionClass: 'straight-16',
      orbCoord: { x: 0.88, y: 0.9 },
      feelTags: ['blast', 'extreme', 'maximum'],
      bpm: 220,
    },
  ]},
  { category: 'SLAM DEATH', grooves: [
    { name: 'Slam Breakdown (Lurch)', kick: 'K-k-K--k-K-k-K--', snare: '--------S-------', subdivisionClass: 'straight-16' },
    { name: 'Bomb Blast', kick: 'KKKKKKKKKKKKKKKK', snare: 'S---S---S---S---', subdivisionClass: 'straight-16' },
    { name: 'Stuttered Double Kick', kick: 'KK-K---KK-K---K-', snare: '----S-------S---', subdivisionClass: 'straight-16' },
    {
      name: 'Half-Time Crushing',
      kick: 'K---K-K-----K---',
      snare: '--------S-------',
      subdivisionClass: 'straight-8',
      orbCoord: { x: 0.2, y: 0.45 },
      feelTags: ['heavy', 'crushing', 'half-time'],
      bpm: 130,
    },
  ]},
  { category: 'BLACK METAL', grooves: [
    {
      name: 'Traditional Blast',
      kick: 'KKKKKKKKKKKKKKKK',
      snare: 'S-S-S-S-S-S-S-S-',
      subdivisionClass: 'straight-16',
    },
    { name: 'Norsecore (Primitive)', kick: 'K-------K-------', snare: '----S-------S---', subdivisionClass: 'straight-8' },
    { name: "D-Beat (Black 'n' Roll)", kick: 'K---K-K---K-K---', snare: '----S-------S---', subdivisionClass: 'straight-8' },
  ]},
  { category: 'GRINDCORE', grooves: [
    { name: 'Traditional Blast', kick: 'KKKKKKKKKKKKKKKK', snare: 'S-S-S-S-S-S-S-S-', subdivisionClass: 'straight-16' },
    { name: 'Hammer Blast (Unison)', kick: 'KKKKKKKKKKKKKKKK', snare: 'SSSSSSSSSSSSSSSS', subdivisionClass: 'straight-16' },
    { name: 'Push Blast (Fotball)', kick: 'KKKKKKKKKKKKKKKK', snare: '-S-S-S-S-S-S-S-S', subdivisionClass: 'straight-16' },
    { name: 'Slam Grind Breakdown', kick: 'K-K-k-K---K-k---', snare: '--------S-------', subdivisionClass: 'straight-16' },
  ]},
  { category: 'METALCORE', grooves: [
    {
      name: 'Metalcore Verse',
      kick: 'K-K---K-K---K-K-',
      snare: '----S-------S---',
      subdivisionClass: 'straight-16',
      orbCoord: { x: 0.48, y: 0.22 },
      feelTags: ['driving', 'verse', 'chug'],
      bpm: 160,
    },
    {
      name: 'D-Beat (Hardcore)',
      kick: 'K---K-K---K-K---',
      snare: '----S-------S---',
      subdivisionClass: 'straight-8',
      orbCoord: { x: 0.78, y: 0.18 },
      feelTags: ['punk', 'd-beat', 'driving'],
      bpm: 180,
    },
    {
      name: 'Half-Time Breakdown',
      kick: 'K-------K-K-----',
      snare: '--------S-------',
      subdivisionClass: 'straight-8',
      orbCoord: { x: 0.15, y: 0.5 },
      feelTags: ['breakdown', 'heavy', 'half-time'],
      bpm: 130,
    },
    { name: 'Gallop Kick Transition', kick: 'K-kkK---K-kkK---', snare: '----S-------S---', subdivisionClass: 'straight-16' },
  ]},
  { category: 'DOOM & SLUDGE', grooves: [
    {
      name: 'Standard Half-Time',
      kick: 'K-------K-------',
      snare: '--------S-------',
      subdivisionClass: 'straight-8',
      orbCoord: { x: 0.15, y: 0.18 },
      feelTags: ['slow', 'heavy', 'half-time'],
      bpm: 100,
    },
    {
      name: 'Funeral Crawl',
      kick: 'K---------------',
      snare: '----------------',
      subdivisionClass: 'straight-8',
      orbCoord: { x: 0.07, y: 0.07 },
      feelTags: ['crawl', 'doom', 'minimal'],
      bpm: 70,
    },
    { name: 'Sludge Pound', kick: 'K---K-K-----K---', snare: '----S-------S---', subdivisionClass: 'straight-16' },
  ]},
  { category: 'PROGRESSIVE METAL', grooves: [
    { name: 'Prog Half-Time', kick: 'K-------K-k-----', snare: '--------S-------', subdivisionClass: 'straight-8' },
    { name: 'Linear Precision', kick: 'K---k---S---k---', snare: '----------------', subdivisionClass: 'straight-16' },
    { name: '7/8 Grouping (2+2+3)', kick: 'K--K--K', snare: '---S---', subdivisionClass: 'straight-8' },
    { name: '5/4 Shift', kick: 'K---K---K---K---K---', snare: '----S-------S-------', subdivisionClass: 'straight-16' },
  ]},
  { category: 'ROCK', grooves: [
    {
      name: 'Basic Rock Beat',
      kick: 'K-------K-------',
      snare: '----S-------S---',
      subdivisionClass: 'straight-8',
      orbCoord: { x: 0.38, y: 0.12 },
      feelTags: ['clean', 'classic', 'backbeat'],
      bpm: 120,
    },
    { name: 'Kick Syncopation', kick: 'K--K----K-------', snare: '----S-------S---', subdivisionClass: 'straight-8' },
    { name: '16th Note Kick', kick: 'K--KK---K--K----', snare: '----S-------S---', subdivisionClass: 'straight-16' },
  ]},
  { category: 'THRASH METAL', grooves: [
    { name: 'Skank Beat (Polka)', kick: 'K---K---K---K---', snare: '--S---S---S---S-', subdivisionClass: 'straight-16' },
    { name: 'Thrash Gallop', kick: 'K-kkK-kkK-kkK-kk', snare: '----S-------S---', subdivisionClass: 'straight-16' },
    { name: 'D-Beat Driving', kick: 'K--kK-k-K--kK-k-', snare: '----S-------S---', subdivisionClass: 'straight-16' },
  ]},
  { category: 'BREAKDOWNS', grooves: [
    { name: 'The Pit Opener', kick: 'K-------K-------', snare: '--------S-------', subdivisionClass: 'straight-8' },
    { name: 'Wall of Groove', kick: 'K---k---K---k---', snare: '--------S-------', subdivisionClass: 'straight-16' },
    { name: 'Stutter Breakdown', kick: 'K-K---K-K-K---K-', snare: '--------S-------', subdivisionClass: 'straight-16' },
    { name: 'The Silence Drop', kick: '----------------', snare: '----------------', subdivisionClass: 'straight-8' },
  ]},
]
