import type { ConfiguratorState, KitPiece, NoteEvent, StepEvent } from '../types'
import { parseNotation, parseCymbalNotation } from './pattern-parser'
import { computeVelocity } from './velocity-engine'
import { createTimingEngine } from './timing-engine'
import { generateFill } from './fill-generator'
import { SUBDIVISIONS } from '../constants/time-signatures'
import { POWER_HAND_OPTIONS } from '../constants/power-hand'

function isCymbal(p: KitPiece): boolean {
  return p.startsWith('HH_') || p.startsWith('RIDE') || p.startsWith('CRASH')
    || p === 'BIG_CRASH' || p.startsWith('CHINA') || p === 'STACK'
    || p.startsWith('SPLASH') || p === 'BELL'
}

export function generatePattern(config: ConfiguratorState): NoteEvent[] {
  const { pattern, midiMap, timeSignature, loopLength, powerHand, overlay, dynamics, fill } = config
  const map = midiMap.map
  const stepsInBar = timeSignature.steps
  const barLengthQn = stepsInBar * 0.25
  const timing = createTimingEngine(dynamics.humanize, dynamics.pushPull)
  const allNotes: NoteEvent[] = []

  let baseSteps: StepEvent[]
  if (pattern.kickNotation !== undefined && pattern.snareNotation !== undefined) {
    baseSteps = parseNotation(pattern.kickNotation, pattern.snareNotation)
    if (pattern.cymbalNotation && pattern.cymbalPiece) {
      baseSteps = [...baseSteps, ...parseCymbalNotation(pattern.cymbalNotation, pattern.cymbalPiece)]
    }
  } else {
    baseSteps = pattern.steps
  }

  const phOption = POWER_HAND_OPTIONS.find(o => o.piece === powerHand.instrument)
  const subdiv = SUBDIVISIONS.find(s => s.name === powerHand.subdivision)

  for (let bar = 0; bar < loopLength; bar++) {
    const barStartQn = bar * barLengthQn
    const isFinalBar = bar === loopLength - 1
    const limbCount: Record<number, number> = {}

    let fillZone = new Set<number>()
    let fillEvents: StepEvent[] = []
    let crashEvent: StepEvent | null = null

    if (isFinalBar && fill.enabled) {
      const fillResult = generateFill(fill, stepsInBar)
      fillZone = fillResult.fillZone
      fillEvents = fillResult.fillEvents
      crashEvent = fillResult.crashEvent
    }

    // Pattern length for wrapping: the pattern's own length, not the
    // position of its last hit (that restarted sparse grooves mid-bar)
    const patLen = (pattern.kickNotation !== undefined && pattern.snareNotation !== undefined)
      ? Math.max(
          pattern.kickNotation.length,
          pattern.snareNotation.length,
          pattern.cymbalNotation && pattern.cymbalPiece ? pattern.cymbalNotation.length : 0,
        )
      : stepsInBar

    // Pattern events
    for (let i = 0; i < stepsInBar; i++) {
      if (fillZone.has(i)) continue

      const patIdx = patLen > 0 ? i % patLen : -1
      const eventsAtStep = baseSteps.filter(e => e.step === patIdx)

      for (const event of eventsAtStep) {
        const pos = i * 0.25
        const pitch = map[event.piece]
        if (pitch === undefined) continue

        const vel = computeVelocity({
          baseVelocity: event.velocity,
          velocityMode: dynamics.velocityMode,
          humanize: dynamics.humanize,
          isLeftFoot: event.piece === 'KICK_L',
          leftFootStrength: dynamics.leftFootStrength,
        })

        const offset = timing.getOffset(bar, i)

        allNotes.push({
          pitch,
          velocity: vel,
          startBeat: barStartQn + pos + offset,
          duration: 0.12,
        })

        limbCount[i] = (limbCount[i] || 0) + 1
      }

      // Kick overlay — adds extra kicks without replacing the groove
      if (overlay?.kick) {
        const oLen = overlay.kick.length
        const oChar = overlay.kick[i % oLen]
        if (oChar === 'K') {
          const pitch = map['KICK_R']
          if (pitch !== undefined) {
            allNotes.push({
              pitch,
              velocity: 127,
              startBeat: barStartQn + i * 0.25,
              duration: 0.12,
            })
          }
        } else if (oChar === 'k') {
          const pitch = map['KICK_R']
          if (pitch !== undefined) {
            allNotes.push({
              pitch,
              velocity: 105,
              startBeat: barStartQn + i * 0.25,
              duration: 0.12,
            })
          }
        }
      }

      // Snare overlay — adds extra snares without replacing the groove
      if (overlay?.snare) {
        const oLen = overlay.snare.length
        const oChar = overlay.snare[i % oLen]
        if (oChar === 'S') {
          const pitch = map['SNARE']
          if (pitch !== undefined) {
            allNotes.push({
              pitch,
              velocity: 127,
              startBeat: barStartQn + i * 0.25,
              duration: 0.12,
            })
          }
        } else if (oChar === 's') {
          const pitch = map['SNARE']
          if (pitch !== undefined) {
            allNotes.push({
              pitch,
              velocity: 105,
              startBeat: barStartQn + i * 0.25,
              duration: 0.12,
            })
          }
        }
      }
    }

    // Fill events
    for (const event of fillEvents) {
      const pos = event.step * 0.25
      const pitch = map[event.piece]
      if (pitch === undefined) continue

      const vel = computeVelocity({
        baseVelocity: event.velocity,
        velocityMode: dynamics.velocityMode,
        humanize: dynamics.humanize,
        isLeftFoot: false,
        leftFootStrength: dynamics.leftFootStrength,
      })

      const offset = timing.getOffset(bar, event.step)

      allNotes.push({
        pitch,
        velocity: vel,
        startBeat: barStartQn + pos + offset,
        duration: 0.12,
      })

      limbCount[event.step] = (limbCount[event.step] || 0) + 1
    }

    // Crash after fill
    if (crashEvent) {
      const pitch = map[crashEvent.piece]
      if (pitch !== undefined) {
        allNotes.push({
          pitch,
          velocity: 127,
          startBeat: barStartQn + stepsInBar * 0.25,
          duration: 0.12,
        })
      }
    }

    // Power hand
    const bakedCymbalSteps = new Set(
      baseSteps.filter(e => isCymbal(e.piece)).map(e => e.step)
    )
    if (phOption && subdiv) {
      for (const step of subdiv.steps) {
        if (step >= stepsInBar) continue
        const stepInt = Math.floor(step)
        if (fillZone.has(stepInt)) continue
        if ((limbCount[stepInt] || 0) >= 3) continue
        const patIdx = patLen > 0 ? stepInt % patLen : -1
        if (bakedCymbalSteps.has(patIdx)) continue

        let pitch = map[phOption.piece]
        if (phOption.variance && powerHand.varianceAmount > 0) {
          if (Math.random() * 100 < powerHand.varianceAmount) {
            const varPiece = phOption.variance[Math.floor(Math.random() * phOption.variance.length)]
            pitch = map[varPiece]
          }
        }

        if (pitch === undefined) continue

        const vel = computeVelocity({
          baseVelocity: powerHand.velocity,
          velocityMode: dynamics.velocityMode,
          humanize: dynamics.humanize,
          isLeftFoot: false,
          leftFootStrength: dynamics.leftFootStrength,
        })

        const offset = timing.getOffset(bar, stepInt)

        allNotes.push({
          pitch,
          velocity: vel,
          startBeat: barStartQn + step * 0.25 + offset,
          duration: 0.12,
        })
      }
    }
  }

  return allNotes
}
