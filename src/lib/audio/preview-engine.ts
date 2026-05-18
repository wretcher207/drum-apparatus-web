import type { ConfiguratorState, KitPiece, NoteEvent } from '../types'
import { generatePattern } from '../midi-engine'

type PreviewNote = NoteEvent & { piece: KitPiece }

type PreviewEngine = {
  start: (config: ConfiguratorState, onStep: (step: number) => void) => void
  stop: () => void
  dispose: () => void
  isRunning: () => boolean
}

const CYMBAL_PIECES = new Set<KitPiece>([
  'HH_CLOSED_TIP', 'HH_CLOSED_EDGE', 'HH_OPEN_1', 'HH_OPEN_2', 'HH_OPEN_3', 'HH_PEDAL',
  'RIDE_TIP', 'RIDE_BELL', 'RIDE_CRASH', 'CRASH_L', 'CRASH_R', 'BIG_CRASH',
  'CHINA_L', 'CHINA_R', 'STACK', 'SPLASH_L', 'SPLASH_R', 'BELL',
])

function makeNoiseBuffer(ctx: AudioContext, seconds = 1.2): AudioBuffer {
  const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * seconds), ctx.sampleRate)
  const data = buffer.getChannelData(0)
  let last = 0
  for (let i = 0; i < data.length; i++) {
    const white = Math.random() * 2 - 1
    last = white * 0.72 + last * 0.28
    data[i] = last
  }
  return buffer
}

function makeDistortionCurve(amount: number): Float32Array<ArrayBuffer> {
  const samples = 2048
  const curve = new Float32Array(samples) as Float32Array<ArrayBuffer>
  const deg = Math.PI / 180
  for (let i = 0; i < samples; i++) {
    const x = i * 2 / samples - 1
    curve[i] = (3 + amount) * x * 20 * deg / (Math.PI + amount * Math.abs(x))
  }
  return curve
}

function createEnvelope(ctx: AudioContext, target: AudioNode, time: number, peak: number, attack: number, decay: number, sustain = 0.0001): GainNode {
  const gain = ctx.createGain()
  gain.gain.cancelScheduledValues(time)
  gain.gain.setValueAtTime(0.0001, time)
  gain.gain.exponentialRampToValueAtTime(Math.max(peak, 0.0002), time + attack)
  gain.gain.exponentialRampToValueAtTime(sustain, time + attack + decay)
  gain.connect(target)
  return gain
}

function scheduleStop(nodes: Array<AudioScheduledSourceNode>, time: number) {
  for (const node of nodes) node.stop(time)
}

function pieceFamily(piece: KitPiece): 'kick' | 'snare' | 'tom' | 'hat' | 'ride' | 'crash' | 'china' | 'stack' | 'bell' {
  if (piece.startsWith('KICK')) return 'kick'
  if (piece.startsWith('SNARE')) return 'snare'
  if (piece.startsWith('TOM')) return 'tom'
  if (piece.startsWith('HH')) return 'hat'
  if (piece.startsWith('RIDE')) return piece === 'RIDE_BELL' ? 'bell' : 'ride'
  if (piece.startsWith('CRASH') || piece === 'BIG_CRASH' || piece.startsWith('SPLASH')) return 'crash'
  if (piece.startsWith('CHINA')) return 'china'
  if (piece === 'STACK') return 'stack'
  return 'bell'
}

function createPreviewEngine(): PreviewEngine {
  let ctx: AudioContext | null = null
  let master: GainNode | null = null
  let compressor: DynamicsCompressorNode | null = null
  let noiseBuffer: AudioBuffer | null = null
  let scheduler: ReturnType<typeof setInterval> | null = null
  let stepClock: ReturnType<typeof setInterval> | null = null
  let running = false

  function ensureContext() {
    if (ctx) return ctx
    ctx = new AudioContext({ latencyHint: 'interactive' })
    master = ctx.createGain()
    master.gain.value = 0.82

    compressor = ctx.createDynamicsCompressor()
    compressor.threshold.value = -18
    compressor.knee.value = 18
    compressor.ratio.value = 7
    compressor.attack.value = 0.006
    compressor.release.value = 0.16

    const limiter = ctx.createGain()
    limiter.gain.value = 0.92
    master.connect(compressor)
    compressor.connect(limiter)
    limiter.connect(ctx.destination)
    noiseBuffer = makeNoiseBuffer(ctx)
    return ctx
  }

  function output(): AudioNode {
    if (!master) throw new Error('Preview engine not initialized')
    return master
  }

  function noiseSource(context: AudioContext) {
    const source = context.createBufferSource()
    source.buffer = noiseBuffer ?? makeNoiseBuffer(context)
    return source
  }

  function playKick(context: AudioContext, time: number, velocity: number, piece: KitPiece) {
    const vol = velocity / 127
    const destination = output()
    const bus = context.createGain()
    const shaper = context.createWaveShaper()
    shaper.curve = makeDistortionCurve(18)
    shaper.oversample = '2x'
    bus.connect(shaper)
    shaper.connect(destination)

    const thump = context.createOscillator()
    thump.type = 'sine'
    thump.frequency.setValueAtTime(piece === 'KICK_L' ? 82 : 92, time)
    thump.frequency.exponentialRampToValueAtTime(38, time + 0.075)
    const thumpGain = createEnvelope(context, bus, time, vol * 1.35, 0.001, 0.22)
    thump.connect(thumpGain)

    const sub = context.createOscillator()
    sub.type = 'triangle'
    sub.frequency.setValueAtTime(48, time)
    sub.frequency.exponentialRampToValueAtTime(34, time + 0.12)
    const subGain = createEnvelope(context, destination, time, vol * 0.42, 0.003, 0.31)
    sub.connect(subGain)

    const click = noiseSource(context)
    const clickFilter = context.createBiquadFilter()
    clickFilter.type = 'bandpass'
    clickFilter.frequency.value = 4200
    clickFilter.Q.value = 5.8
    const clickGain = createEnvelope(context, destination, time, vol * 0.55, 0.001, 0.028)
    click.connect(clickFilter)
    clickFilter.connect(clickGain)

    thump.start(time); sub.start(time); click.start(time)
    scheduleStop([thump, sub, click], time + 0.42)
  }

  function playSnare(context: AudioContext, time: number, velocity: number, piece: KitPiece) {
    const vol = velocity / 127
    const destination = output()
    const isGhost = piece === 'SNARE_GHOST' || velocity < 70
    const isFlam = piece === 'SNARE_FLAM'
    const hitTime = isFlam ? time + 0.012 : time

    if (isFlam) playSnare(context, time, Math.max(62, velocity - 35), 'SNARE_GHOST')

    const crackBus = context.createGain()
    const shaper = context.createWaveShaper()
    shaper.curve = makeDistortionCurve(isGhost ? 8 : 24)
    shaper.oversample = '2x'
    crackBus.connect(shaper)
    shaper.connect(destination)

    const body = context.createOscillator()
    body.type = 'triangle'
    body.frequency.setValueAtTime(isGhost ? 175 : 205, hitTime)
    body.frequency.exponentialRampToValueAtTime(118, hitTime + 0.08)
    const bodyGain = createEnvelope(context, crackBus, hitTime, vol * (isGhost ? 0.22 : 0.78), 0.001, isGhost ? 0.08 : 0.16)
    body.connect(bodyGain)

    const wire = noiseSource(context)
    const wireHigh = context.createBiquadFilter()
    wireHigh.type = 'highpass'
    wireHigh.frequency.value = isGhost ? 1900 : 1250
    const wirePeak = context.createBiquadFilter()
    wirePeak.type = 'bandpass'
    wirePeak.frequency.value = isGhost ? 3600 : 2450
    wirePeak.Q.value = isGhost ? 2.2 : 1.2
    const wireGain = createEnvelope(context, crackBus, hitTime, vol * (isGhost ? 0.22 : 0.88), 0.001, isGhost ? 0.06 : 0.2)
    wire.connect(wireHigh)
    wireHigh.connect(wirePeak)
    wirePeak.connect(wireGain)

    body.start(hitTime); wire.start(hitTime)
    scheduleStop([body, wire], hitTime + 0.36)
  }

  function playTom(context: AudioContext, time: number, velocity: number, piece: KitPiece) {
    const vol = velocity / 127
    const destination = output()
    const freqs: Record<string, number> = { TOM_1: 185, TOM_2: 145, TOM_3: 110, TOM_4: 82 }
    const start = freqs[piece] ?? 130
    const osc = context.createOscillator()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(start, time)
    osc.frequency.exponentialRampToValueAtTime(start * 0.62, time + 0.18)
    const gain = createEnvelope(context, destination, time, vol * 0.92, 0.002, 0.34)
    osc.connect(gain)

    const click = noiseSource(context)
    const filter = context.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.value = start * 9
    filter.Q.value = 1.5
    const clickGain = createEnvelope(context, destination, time, vol * 0.16, 0.001, 0.055)
    click.connect(filter); filter.connect(clickGain)

    osc.start(time); click.start(time)
    scheduleStop([osc, click], time + 0.46)
  }

  function playCymbal(context: AudioContext, time: number, velocity: number, piece: KitPiece) {
    const vol = velocity / 127
    const destination = output()
    const family = pieceFamily(piece)
    const metallic = context.createGain()
    metallic.connect(destination)

    const duration = family === 'hat' ? (piece.includes('OPEN') ? 0.48 : 0.12)
      : family === 'ride' ? 0.34
      : family === 'stack' ? 0.26
      : family === 'china' ? 0.88
      : family === 'bell' ? 0.55
      : 1.25

    const noise = noiseSource(context)
    const high = context.createBiquadFilter()
    high.type = 'highpass'
    high.frequency.value = family === 'hat' ? 7600 : family === 'china' ? 4300 : 5200
    const peak = context.createBiquadFilter()
    peak.type = 'bandpass'
    peak.frequency.value = family === 'bell' ? 6400 : family === 'stack' ? 5200 : family === 'china' ? 3900 : 7600
    peak.Q.value = family === 'hat' ? 2.5 : 1.1
    const gain = createEnvelope(context, metallic, time, vol * (family === 'hat' ? 0.22 : 0.42), 0.001, duration)
    noise.connect(high); high.connect(peak); peak.connect(gain)

    const partials = family === 'bell' ? [820, 1470, 2610] : [3430, 4010, 5120, 6840]
    const oscs: OscillatorNode[] = []
    partials.forEach((freq, idx) => {
      const osc = context.createOscillator()
      osc.type = idx % 2 ? 'square' : 'triangle'
      osc.frequency.setValueAtTime(freq * (1 + (Math.random() - 0.5) * 0.01), time)
      const oscGain = createEnvelope(context, metallic, time, vol * (family === 'bell' ? 0.12 : 0.035), 0.001, duration * 0.72)
      osc.connect(oscGain)
      osc.start(time)
      oscs.push(osc)
    })

    noise.start(time)
    scheduleStop([noise, ...oscs], time + duration + 0.08)
  }

  function playPiece(context: AudioContext, note: PreviewNote, time: number) {
    if (note.velocity <= 0) return
    if (note.piece.startsWith('KICK')) playKick(context, time, note.velocity, note.piece)
    else if (note.piece.startsWith('SNARE')) playSnare(context, time, note.velocity, note.piece)
    else if (note.piece.startsWith('TOM')) playTom(context, time, note.velocity, note.piece)
    else if (CYMBAL_PIECES.has(note.piece)) playCymbal(context, time, note.velocity, note.piece)
  }

  function getPreviewNotes(config: ConfiguratorState): PreviewNote[] {
    const pitchToPiece = new Map<number, KitPiece>()
    for (const [piece, pitch] of Object.entries(config.midiMap.map) as Array<[KitPiece, number]>) {
      if (!pitchToPiece.has(pitch)) pitchToPiece.set(pitch, piece)
    }

    return generatePattern(config)
      .map((note) => ({ ...note, piece: pitchToPiece.get(note.pitch) ?? 'SNARE' }))
      .sort((a, b) => a.startBeat - b.startBeat)
  }

  function stop() {
    if (scheduler) clearInterval(scheduler)
    if (stepClock) clearInterval(stepClock)
    scheduler = null
    stepClock = null
    running = false
  }

  function start(config: ConfiguratorState, onStep: (step: number) => void) {
    stop()
    const context = ensureContext()
    if (context.state === 'suspended') void context.resume()

    const notes = getPreviewNotes(config)
    const secondsPerBeat = 60 / config.bpm
    const loopBeats = config.loopLength * config.timeSignature.steps * 0.25
    const loopSeconds = loopBeats * secondsPerBeat
    const stepSeconds = secondsPerBeat * 0.25
    const startedAt = context.currentTime + 0.05
    const scheduleAhead = 0.14
    let loopIndex = 0
    let noteIndex = 0

    running = true
    onStep(0)

    scheduler = setInterval(() => {
      const now = context.currentTime
      while (startedAt + (loopIndex + 1) * loopSeconds < now + scheduleAhead) {
        loopIndex += 1
        noteIndex = 0
      }

      while (noteIndex < notes.length) {
        const note = notes[noteIndex]
        const noteTime = startedAt + loopIndex * loopSeconds + note.startBeat * secondsPerBeat
        if (noteTime > now + scheduleAhead) break
        if (noteTime >= now - 0.02) playPiece(context, note, noteTime)
        noteIndex += 1
      }
    }, 24)

    stepClock = setInterval(() => {
      const elapsed = Math.max(0, context.currentTime - startedAt)
      const step = Math.floor((elapsed % loopSeconds) / stepSeconds) % config.timeSignature.steps
      onStep(step)
    }, 30)
  }

  function dispose() {
    stop()
    if (ctx) void ctx.close()
    ctx = null
    master = null
    compressor = null
    noiseBuffer = null
  }

  return { start, stop, dispose, isRunning: () => running }
}

export { createPreviewEngine }
