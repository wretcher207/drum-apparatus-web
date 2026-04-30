// Synthesized drum-kit voices via Web Audio.
// No sample files required. Each kit-piece group has a small synthesis recipe.

import type { KitPiece } from '../types'

let ctx: AudioContext | null = null
let masterGain: GainNode | null = null

export function getCtx(): AudioContext {
  if (!ctx) {
    ctx = new (window.AudioContext || (window as any).webkitAudioContext)()
    masterGain = ctx.createGain()
    masterGain.gain.value = 0.8
    masterGain.connect(ctx.destination)
  }
  return ctx
}

export function setMasterVolume(v: number): void {
  if (!masterGain || !ctx) return
  // v in 0..100
  const g = Math.max(0, Math.min(1, v / 100))
  masterGain.gain.setTargetAtTime(g * 0.9, ctx.currentTime, 0.02)
}

export async function ensureRunning(): Promise<void> {
  const c = getCtx()
  if (c.state !== 'running') await c.resume()
}

type Group = 'kick' | 'snare' | 'tom' | 'hat-closed' | 'hat-open' | 'ride' | 'crash' | 'effect'

function group(p: KitPiece): Group {
  if (p.startsWith('KICK')) return 'kick'
  if (p.startsWith('SNARE')) return 'snare'
  if (p.startsWith('TOM')) return 'tom'
  if (p === 'HH_OPEN_1' || p === 'HH_OPEN_2' || p === 'HH_OPEN_3' || p === 'HH_PEDAL') return 'hat-open'
  if (p.startsWith('HH')) return 'hat-closed'
  if (p.startsWith('RIDE')) return 'ride'
  if (p.startsWith('CRASH') || p === 'BIG_CRASH') return 'crash'
  return 'effect'
}

function tomFreq(p: KitPiece): number {
  if (p === 'TOM_1') return 220
  if (p === 'TOM_2') return 175
  if (p === 'TOM_3') return 130
  return 95
}

function noiseBuffer(c: AudioContext, secs = 1): AudioBuffer {
  const buf = c.createBuffer(1, c.sampleRate * secs, c.sampleRate)
  const d = buf.getChannelData(0)
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
  return buf
}

let cachedNoise: AudioBuffer | null = null
function getNoise(c: AudioContext): AudioBuffer {
  if (!cachedNoise) cachedNoise = noiseBuffer(c, 2)
  return cachedNoise
}

export function trigger(piece: KitPiece, when: number, velocity = 100): void {
  const c = getCtx()
  if (!masterGain) return
  const g = group(piece)
  const v = Math.max(0, Math.min(1, velocity / 127))

  if (g === 'kick') {
    const osc = c.createOscillator()
    const gain = c.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(140, when)
    osc.frequency.exponentialRampToValueAtTime(45, when + 0.12)
    gain.gain.setValueAtTime(0.0001, when)
    gain.gain.exponentialRampToValueAtTime(0.95 * v, when + 0.005)
    gain.gain.exponentialRampToValueAtTime(0.0001, when + 0.32)
    osc.connect(gain).connect(masterGain)
    osc.start(when)
    osc.stop(when + 0.4)
    // click body
    const click = c.createBufferSource()
    click.buffer = getNoise(c)
    const clickGain = c.createGain()
    clickGain.gain.setValueAtTime(0.0001, when)
    clickGain.gain.exponentialRampToValueAtTime(0.4 * v, when + 0.001)
    clickGain.gain.exponentialRampToValueAtTime(0.0001, when + 0.04)
    const clickHP = c.createBiquadFilter()
    clickHP.type = 'bandpass'
    clickHP.frequency.value = 2200
    click.connect(clickHP).connect(clickGain).connect(masterGain)
    click.start(when)
    click.stop(when + 0.06)
  } else if (g === 'snare') {
    const noise = c.createBufferSource()
    noise.buffer = getNoise(c)
    const noiseHP = c.createBiquadFilter()
    noiseHP.type = 'highpass'
    noiseHP.frequency.value = 1500
    const noiseGain = c.createGain()
    noiseGain.gain.setValueAtTime(0.0001, when)
    noiseGain.gain.exponentialRampToValueAtTime(0.7 * v, when + 0.002)
    noiseGain.gain.exponentialRampToValueAtTime(0.0001, when + 0.18)
    noise.connect(noiseHP).connect(noiseGain).connect(masterGain)
    noise.start(when)
    noise.stop(when + 0.22)
    // body tone
    const tone = c.createOscillator()
    const toneGain = c.createGain()
    tone.type = 'triangle'
    tone.frequency.setValueAtTime(220, when)
    tone.frequency.exponentialRampToValueAtTime(140, when + 0.08)
    toneGain.gain.setValueAtTime(0.0001, when)
    toneGain.gain.exponentialRampToValueAtTime(0.45 * v, when + 0.003)
    toneGain.gain.exponentialRampToValueAtTime(0.0001, when + 0.12)
    tone.connect(toneGain).connect(masterGain)
    tone.start(when)
    tone.stop(when + 0.15)
  } else if (g === 'tom') {
    const f = tomFreq(piece)
    const osc = c.createOscillator()
    const gain = c.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(f * 1.6, when)
    osc.frequency.exponentialRampToValueAtTime(f, when + 0.05)
    osc.frequency.exponentialRampToValueAtTime(f * 0.8, when + 0.4)
    gain.gain.setValueAtTime(0.0001, when)
    gain.gain.exponentialRampToValueAtTime(0.7 * v, when + 0.005)
    gain.gain.exponentialRampToValueAtTime(0.0001, when + 0.45)
    osc.connect(gain).connect(masterGain)
    osc.start(when)
    osc.stop(when + 0.5)
  } else if (g === 'hat-closed') {
    const noise = c.createBufferSource()
    noise.buffer = getNoise(c)
    const hp = c.createBiquadFilter()
    hp.type = 'highpass'
    hp.frequency.value = 7000
    const gain = c.createGain()
    gain.gain.setValueAtTime(0.0001, when)
    gain.gain.exponentialRampToValueAtTime(0.35 * v, when + 0.001)
    gain.gain.exponentialRampToValueAtTime(0.0001, when + 0.045)
    noise.connect(hp).connect(gain).connect(masterGain)
    noise.start(when)
    noise.stop(when + 0.06)
  } else if (g === 'hat-open') {
    const noise = c.createBufferSource()
    noise.buffer = getNoise(c)
    const hp = c.createBiquadFilter()
    hp.type = 'highpass'
    hp.frequency.value = 5500
    const gain = c.createGain()
    gain.gain.setValueAtTime(0.0001, when)
    gain.gain.exponentialRampToValueAtTime(0.4 * v, when + 0.002)
    gain.gain.exponentialRampToValueAtTime(0.0001, when + 0.32)
    noise.connect(hp).connect(gain).connect(masterGain)
    noise.start(when)
    noise.stop(when + 0.34)
  } else if (g === 'ride') {
    const noise = c.createBufferSource()
    noise.buffer = getNoise(c)
    const bp = c.createBiquadFilter()
    bp.type = 'bandpass'
    bp.frequency.value = 5200
    bp.Q.value = 2
    const tone = c.createOscillator()
    tone.type = 'square'
    tone.frequency.value = 880
    const gain = c.createGain()
    gain.gain.setValueAtTime(0.0001, when)
    gain.gain.exponentialRampToValueAtTime(0.25 * v, when + 0.005)
    gain.gain.exponentialRampToValueAtTime(0.0001, when + 0.5)
    noise.connect(bp).connect(gain).connect(masterGain)
    const toneG = c.createGain()
    toneG.gain.setValueAtTime(0.0001, when)
    toneG.gain.exponentialRampToValueAtTime(0.05 * v, when + 0.005)
    toneG.gain.exponentialRampToValueAtTime(0.0001, when + 0.4)
    tone.connect(toneG).connect(masterGain)
    noise.start(when)
    noise.stop(when + 0.55)
    tone.start(when)
    tone.stop(when + 0.45)
  } else if (g === 'crash') {
    const noise = c.createBufferSource()
    noise.buffer = getNoise(c)
    const hp = c.createBiquadFilter()
    hp.type = 'highpass'
    hp.frequency.value = 3500
    const gain = c.createGain()
    gain.gain.setValueAtTime(0.0001, when)
    gain.gain.exponentialRampToValueAtTime(0.55 * v, when + 0.005)
    gain.gain.exponentialRampToValueAtTime(0.0001, when + 1.4)
    noise.connect(hp).connect(gain).connect(masterGain)
    noise.start(when)
    noise.stop(when + 1.5)
  } else {
    // generic effect / china / stack / splash / bell — bright transient
    const noise = c.createBufferSource()
    noise.buffer = getNoise(c)
    const bp = c.createBiquadFilter()
    bp.type = 'bandpass'
    bp.frequency.value = 4500
    bp.Q.value = 1.5
    const gain = c.createGain()
    gain.gain.setValueAtTime(0.0001, when)
    gain.gain.exponentialRampToValueAtTime(0.4 * v, when + 0.003)
    gain.gain.exponentialRampToValueAtTime(0.0001, when + 0.6)
    noise.connect(bp).connect(gain).connect(masterGain)
    noise.start(when)
    noise.stop(when + 0.7)
  }
}
