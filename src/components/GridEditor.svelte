<script lang="ts">
  import { configuratorStore } from '../lib/stores/configurator'
  import { addCustomGroove } from '../lib/stores/library'
  import { sessionStore, addToSession } from '../lib/stores/session'
  import { transportStore } from '../lib/stores/transport'
  import { ALL_KIT_PIECES, KIT_PIECE_LABELS } from '../lib/constants/kit-pieces'
  import { stepsToNotation } from '../lib/midi-engine'
  import type { KitPiece } from '../lib/types'
  import GridCell from './GridCell.svelte'
  import CrtChip from './chassis/CrtChip.svelte'

  type Tab = 'GRID' | 'NOTATION' | 'VELOCITY'
  let tab = $state<Tab>('GRID')

  let steps = $derived($configuratorStore.timeSignature.steps)
  let events = $derived($configuratorStore.pattern.steps)
  let currentStep = $derived($transportStore.currentStep)
  let bpm = $derived($configuratorStore.bpm)
  let patternName = $derived($configuratorStore.pattern.name)

  function eventAt(piece: KitPiece, step: number) {
    return events.find(e => e.step === step && e.piece === piece)
  }

  function toggleStep(piece: KitPiece, step: number) {
    configuratorStore.update(state => {
      if (state.pattern.phrase) return state  // phrase grooves are edited in the Phrase Builder
      const cur = [...state.pattern.steps]
      const i = cur.findIndex(e => e.step === step && e.piece === piece)
      if (i >= 0) cur.splice(i, 1)
      else cur.push({ step, piece, velocity: 127, articulation: 'hard' })
      return { ...state, pattern: { ...state.pattern, steps: cur, kickNotation: undefined, snareNotation: undefined } }
    })
  }
  function cycleVelocity(piece: KitPiece, step: number) {
    const v = [127, 110, 80, 45]
    configuratorStore.update(state => {
      if (state.pattern.phrase) return state  // phrase grooves are edited in the Phrase Builder
      const cur = [...state.pattern.steps]
      const ex = cur.find(e => e.step === step && e.piece === piece)
      if (ex) {
        const idx = v.indexOf(ex.velocity)
        ex.velocity = v[(idx + 1) % v.length]
      } else cur.push({ step, piece, velocity: 127, articulation: 'hard' })
      return { ...state, pattern: { ...state.pattern, steps: cur, kickNotation: undefined, snareNotation: undefined } }
    })
  }

  function clearAll() {
    if ($configuratorStore.pattern.phrase) return
    if (!confirm('Clear all steps?')) return
    configuratorStore.update(s => ({ ...s, pattern: { ...s.pattern, steps: [], kickNotation: undefined, snareNotation: undefined } }))
  }

  function saveCustom() {
    const name = prompt('Name this custom groove:')
    if (!name) return
    const state = $configuratorStore
    const { kick, snare } = stepsToNotation(state.pattern.steps, state.timeSignature.steps)
    addCustomGroove({ name, kick, snare })
  }

  function addCurrentToSession() {
    addToSession()
  }

  // text notation lines (kick/snare)
  const notation = $derived.by(() => {
    const k = stepsToNotation($configuratorStore.pattern.steps, steps)
    return k
  })

  // pieces shown — collapse rows that have no events to keep the screen tight
  const visiblePieces = $derived.by(() => {
    const used = new Set(events.map(e => e.piece))
    // Always show core kit (kick/snare/hats), plus any pieces in use
    const core: KitPiece[] = ['KICK_R', 'KICK_L', 'SNARE', 'SNARE_FLAM', 'HH_CLOSED_TIP', 'HH_OPEN_1', 'RIDE_TIP', 'CRASH_L', 'CRASH_R']
    return ALL_KIT_PIECES.filter(p => core.includes(p) || used.has(p))
  })

  const sessionCount = $derived($sessionStore.items.length)
</script>

<div class="hstack" style="gap:8px;justify-content:flex-end;margin-bottom:6px;flex-wrap:wrap;">
  <button class="btn sm warn" onclick={clearAll}>Clear</button>
  <button class="btn sm" onclick={saveCustom}>Save as Custom</button>
  <button class="btn sm" onclick={addCurrentToSession}>+ Add to Session</button>
</div>

<div class="crt">
  <div class="crt-inner">
    <div class="hstack" style="justify-content:space-between;margin-bottom:10px;flex-wrap:wrap;gap:10px;">
      <div class="crt-tabs">
        <button class="crt-tab {tab === 'GRID' ? 'active' : ''}" onclick={() => tab = 'GRID'}>{tab === 'GRID' ? '◉' : '○'} GRID</button>
        <button class="crt-tab {tab === 'NOTATION' ? 'active' : ''}" onclick={() => tab = 'NOTATION'}>{tab === 'NOTATION' ? '◉' : '○'} NOTATION</button>
      </div>
      <div class="hstack" style="gap:14px;flex-wrap:wrap;">
        <CrtChip cap="STEPS" value={steps} />
        <CrtChip cap="BPM" value={bpm} />
        <CrtChip cap="PAT" value={patternName.toUpperCase().replace(/\s+/g, '_').slice(0, 18)} />
        <CrtChip cap="QUEUE" value={sessionCount} />
      </div>
    </div>

    {#if tab === 'GRID'}
      <div class="seq-grid">
        <div class="seq-rownames">
          {#each visiblePieces as piece}
            <div class="seq-rowname" title={KIT_PIECE_LABELS[piece]}>{KIT_PIECE_LABELS[piece]}</div>
          {/each}
        </div>

        <div class="seq-body">
          <div class="seq-header" style="grid-template-columns: repeat({steps}, minmax(0,1fr));">
            {#each Array(steps) as _, i}
              <div class="seq-stepnum {(i + 1) % 4 === 0 || i === 0 ? 'beat' : ''}">{i + 1}</div>
            {/each}
          </div>
          <div class="seq-rows">
            {#each visiblePieces as piece}
              <div class="seq-row" style="grid-template-columns: repeat({steps}, minmax(0,1fr));">
                {#each Array(steps) as _, i}
                  {@const ev = eventAt(piece, i)}
                  <GridCell
                    active={!!ev}
                    velocity={ev?.velocity ?? 0}
                    onToggle={() => toggleStep(piece, i)}
                    onVelocityCycle={() => cycleVelocity(piece, i)}
                    isBeat={(i + 1) % 4 === 0 || i === steps - 1}
                    isPlaying={i === currentStep}
                  />
                {/each}
              </div>
            {/each}
          </div>
        </div>
      </div>
    {:else}
      <div class="notation-row">
        <div class="lbl">K&gt;</div>
        <pre>{notation.kick || '. . . . . . . . . . . . . . . .'}</pre>
        <div class="lbl">S&gt;</div>
        <pre>{notation.snare || '. . . . . . . . . . . . . . . .'}</pre>
      </div>
    {/if}
  </div>
</div>
