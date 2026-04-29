import * as Tone from 'tone'
import type { KitPiece } from '../types'

type Voice = {
  trigger: (velocity: number, time: number) => void
  dispose: () => void
}

let voices: Partial<Record<KitPiece, Voice>> | null = null
let masterBus: Tone.Gain | null = null

function ensureVoices(): Partial<Record<KitPiece, Voice>> {
  if (voices) return voices

  masterBus = new Tone.Gain(0.7).toDestination()
  const compressor = new Tone.Compressor(-18, 4).connect(masterBus)

  const kick = new Tone.MembraneSynth({
    pitchDecay: 0.04,
    octaves: 6,
    oscillator: { type: 'sine' },
    envelope: { attack: 0.001, decay: 0.35, sustain: 0, release: 0.4 },
  }).connect(compressor)

  const snareNoise = new Tone.NoiseSynth({
    noise: { type: 'white' },
    envelope: { attack: 0.001, decay: 0.18, sustain: 0 },
  }).connect(compressor)
  const snareTone = new Tone.MembraneSynth({
    pitchDecay: 0.02,
    octaves: 4,
    envelope: { attack: 0.001, decay: 0.14, sustain: 0, release: 0.1 },
  }).connect(compressor)

  const hatClosed = new Tone.MetalSynth({
    envelope: { attack: 0.001, decay: 0.04, release: 0.02 },
    harmonicity: 5.1,
    modulationIndex: 32,
    resonance: 4000,
    octaves: 1.5,
  }).connect(compressor)
  hatClosed.volume.value = -18

  const hatOpen = new Tone.MetalSynth({
    envelope: { attack: 0.001, decay: 0.3, release: 0.2 },
    harmonicity: 5.1,
    modulationIndex: 32,
    resonance: 4000,
    octaves: 1.5,
  }).connect(compressor)
  hatOpen.volume.value = -20

  const ride = new Tone.MetalSynth({
    envelope: { attack: 0.001, decay: 0.6, release: 0.3 },
    harmonicity: 3.1,
    modulationIndex: 16,
    resonance: 3000,
    octaves: 1.2,
  }).connect(compressor)
  ride.volume.value = -22

  const crash = new Tone.MetalSynth({
    envelope: { attack: 0.001, decay: 1.4, release: 0.6 },
    harmonicity: 5.1,
    modulationIndex: 32,
    resonance: 6000,
    octaves: 2,
  }).connect(compressor)
  crash.volume.value = -16

  const tomLow = new Tone.MembraneSynth({
    pitchDecay: 0.05,
    octaves: 4,
    envelope: { attack: 0.001, decay: 0.4, sustain: 0, release: 0.3 },
  }).connect(compressor)
  const tomMid = new Tone.MembraneSynth({
    pitchDecay: 0.04,
    octaves: 4,
    envelope: { attack: 0.001, decay: 0.32, sustain: 0, release: 0.25 },
  }).connect(compressor)
  const tomHigh = new Tone.MembraneSynth({
    pitchDecay: 0.03,
    octaves: 4,
    envelope: { attack: 0.001, decay: 0.25, sustain: 0, release: 0.2 },
  }).connect(compressor)

  const v = (vel: number) => Math.max(0.05, Math.min(1, vel / 127))

  const kickVoice: Voice = {
    trigger: (vel, time) => kick.triggerAttackRelease('C1', '8n', time, v(vel)),
    dispose: () => kick.dispose(),
  }
  const snareVoice: Voice = {
    trigger: (vel, time) => {
      snareNoise.triggerAttackRelease('16n', time, v(vel))
      snareTone.triggerAttackRelease('G2', '32n', time, v(vel) * 0.6)
    },
    dispose: () => { snareNoise.dispose(); snareTone.dispose() },
  }
  const ghostSnareVoice: Voice = {
    trigger: (vel, time) => {
      snareNoise.triggerAttackRelease('32n', time, v(vel) * 0.45)
    },
    dispose: () => {},
  }
  const hatClosedVoice: Voice = {
    trigger: (vel, time) => hatClosed.triggerAttackRelease('C5', '32n', time, v(vel)),
    dispose: () => hatClosed.dispose(),
  }
  const hatOpenVoice: Voice = {
    trigger: (vel, time) => hatOpen.triggerAttackRelease('C5', '8n', time, v(vel)),
    dispose: () => hatOpen.dispose(),
  }
  const rideVoice: Voice = {
    trigger: (vel, time) => ride.triggerAttackRelease('A4', '8n', time, v(vel) * 0.85),
    dispose: () => ride.dispose(),
  }
  const crashVoice: Voice = {
    trigger: (vel, time) => crash.triggerAttackRelease('C5', '2n', time, v(vel)),
    dispose: () => crash.dispose(),
  }
  const tom1Voice: Voice = {
    trigger: (vel, time) => tomHigh.triggerAttackRelease('A2', '8n', time, v(vel)),
    dispose: () => tomHigh.dispose(),
  }
  const tom2Voice: Voice = {
    trigger: (vel, time) => tomMid.triggerAttackRelease('F2', '8n', time, v(vel)),
    dispose: () => tomMid.dispose(),
  }
  const tom3Voice: Voice = {
    trigger: (vel, time) => tomLow.triggerAttackRelease('D2', '8n', time, v(vel)),
    dispose: () => tomLow.dispose(),
  }
  const tom4Voice: Voice = {
    trigger: (vel, time) => tomLow.triggerAttackRelease('A1', '8n', time, v(vel)),
    dispose: () => tomLow.dispose(),
  }

  voices = {
    KICK_R: kickVoice,
    KICK_L: kickVoice,
    SNARE: snareVoice,
    SNARE_FLAM: snareVoice,
    SNARE_RIM: snareVoice,
    SNARE_GHOST: ghostSnareVoice,
    TOM_1: tom1Voice,
    TOM_2: tom2Voice,
    TOM_3: tom3Voice,
    TOM_4: tom4Voice,
    HH_CLOSED_TIP: hatClosedVoice,
    HH_CLOSED_EDGE: hatClosedVoice,
    HH_OPEN_1: hatOpenVoice,
    HH_OPEN_2: hatOpenVoice,
    HH_OPEN_3: hatOpenVoice,
    HH_PEDAL: hatClosedVoice,
    RIDE_TIP: rideVoice,
    RIDE_BELL: rideVoice,
    RIDE_CRASH: rideVoice,
    CRASH_L: crashVoice,
    CRASH_R: crashVoice,
    BIG_CRASH: crashVoice,
    CHINA_L: crashVoice,
    CHINA_R: crashVoice,
    STACK: hatClosedVoice,
    SPLASH_L: crashVoice,
    SPLASH_R: crashVoice,
    BELL: rideVoice,
  }

  return voices
}

export function triggerPiece(piece: KitPiece, velocity: number, time: number): void {
  const v = ensureVoices()
  const voice = v[piece]
  if (voice) voice.trigger(velocity, time)
}

export function disposeSampler(): void {
  if (!voices) return
  const seen = new Set<Voice>()
  for (const v of Object.values(voices)) {
    if (v && !seen.has(v)) {
      seen.add(v)
      v.dispose()
    }
  }
  voices = null
  masterBus?.dispose()
  masterBus = null
}
