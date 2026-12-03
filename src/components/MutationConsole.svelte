<script lang="ts">
  import { configuratorStore } from '../lib/stores/configurator'
  import { POWER_HAND_OPTIONS } from '../lib/constants/power-hand'
  import { SUBDIVISIONS } from '../lib/constants/time-signatures'
  import { parseNotation } from '../lib/midi-engine/pattern-parser'

  // Human Error presets
  type HEPreset = { name: string; humanize: number; pushPull: number }
  const HE_PRESETS: HEPreset[] = [
    { name: 'Machine',   humanize: 0,   pushPull: 0   },
    { name: 'Nervous',   humanize: 55,  pushPull: 20  },
    { name: 'Studio',    humanize: 30,  pushPull: 5   },
    { name: 'Tired',     humanize: 60,  pushPull: -15 },
    { name: 'Panic',     humanize: 20,  pushPull: 30  },
    { name: 'Caveman',   humanize: 75,  pushPull: 0   },
    { name: 'Broken',    humanize: 85,  pushPull: -30 },
  ]

  let activePreset = $state<string | null>(null)

  function applyPreset(p: HEPreset) {
    activePreset = p.name
    configuratorStore.update(s => ({
      ...s,
      dynamics: { ...s.dynamics, humanize: p.humanize, pushPull: p.pushPull },
    }))
  }

  // Dominant limb instruments
  const DL_INSTRUMENTS = POWER_HAND_OPTIONS.map(o => ({ value: o.piece, label: o.name }))

  // Groove DNA metrics
  const dna = $derived.by(() => {
    const c = $configuratorStore
    const steps = c.timeSignature.steps
    const totalHits = c.pattern.steps.length
    const kicks = c.pattern.steps.filter(e => e.piece === 'KICK_R' || e.piece === 'KICK_L').length
    const snares = c.pattern.steps.filter(e => e.piece === 'SNARE').length

    const density = Math.min(100, Math.round((totalHits / (steps * 2)) * 100))
    const aggression = Math.min(100, Math.round(((kicks / steps) * 50) + ((c.bpm - 60) / 240 * 50)))
    const stability = Math.max(0, 100 - c.dynamics.humanize - Math.abs(c.dynamics.pushPull) / 2)
    const humanError = Math.round((c.dynamics.humanize * 0.7) + (Math.abs(c.dynamics.pushPull) * 0.15))
    const blastRisk = Math.min(100, Math.round(((kicks / steps) * 40) + (c.bpm / 300 * 60)))

    // Syncopation: count off-beat hits (steps not divisible by 4)
    const offBeats = c.pattern.steps.filter(e => e.step % 4 !== 0).length
    const syncopation = Math.min(100, Math.round((offBeats / Math.max(1, totalHits)) * 100))

    return { density, aggression, stability: Math.round(stability), humanError, blastRisk, syncopation }
  })

  function dnaFillClass(val: number, invert = false): string {
    const v = invert ? 100 - val : val
    if (v >= 80) return 'crit'
    if (v >= 55) return 'hi'
    return ''
  }

  // Mutation actions
  function tighten() {
    configuratorStore.update(s => ({
      ...s,
      dynamics: {
        ...s.dynamics,
        humanize: Math.max(0, s.dynamics.humanize - 15),
        pushPull: Math.round(s.dynamics.pushPull * 0.5),
      },
    }))
    activePreset = null
  }

  function dehumanize() {
    configuratorStore.update(s => ({
      ...s,
      dynamics: { ...s.dynamics, humanize: 0, pushPull: 0 },
    }))
    activePreset = 'Machine'
  }

  function mutate() {
    // Nudge random steps: flip a handful of low-priority hits
    configuratorStore.update(s => {
      if (s.pattern.phrase) return s
      const cur = [...s.pattern.steps]
      const steps = s.timeSignature.steps
      // Add or remove 1-2 random kicks
      const mutations = Math.floor(Math.random() * 3) + 1
      for (let m = 0; m < mutations; m++) {
        const step = Math.floor(Math.random() * steps)
        const hasKick = cur.findIndex(e => e.step === step && (e.piece === 'KICK_R' || e.piece === 'KICK_L'))
        if (hasKick >= 0 && Math.random() > 0.5) {
          cur.splice(hasKick, 1)
        } else if (hasKick < 0 && Math.random() > 0.6) {
          cur.push({ step, piece: 'KICK_R', velocity: Math.floor(Math.random() * 40 + 80), articulation: 'hard' })
        }
      }
      return { ...s, pattern: { ...s.pattern, steps: cur, kickNotation: undefined, snareNotation: undefined } }
    })
  }

  function resetToBase() {
    configuratorStore.update(s => {
      if (s.pattern.kickNotation && s.pattern.snareNotation) {
        return {
          ...s,
          pattern: {
            ...s.pattern,
            steps: parseNotation(s.pattern.kickNotation, s.pattern.snareNotation),
          },
          overlay: { kick: '', snare: '' },
          dynamics: { ...s.dynamics, humanize: 45, pushPull: 0 },
        }
      }
      return { ...s, overlay: { kick: '', snare: '' } }
    })
    activePreset = null
  }
</script>

<div class="mutation-console" role="region" aria-label="Mutation console">

  <!-- HUMAN ERROR ENGINE -->
  <div class="mut-section">
    <div class="mut-section-title">
      Human Error Engine
      <span style="font-family:var(--font-mono);font-size:8px;color:var(--slime-dim);">
        HUM {$configuratorStore.dynamics.humanize}% · PP {$configuratorStore.dynamics.pushPull}
      </span>
    </div>

    <div class="her-row">
      <div class="her-label">Vel Drift</div>
      <input
        class="her-slider"
        type="range" min={0} max={100}
        value={$configuratorStore.dynamics.humanize}
        oninput={(e) => {
          activePreset = null
          configuratorStore.update(s => ({ ...s, dynamics: { ...s.dynamics, humanize: Number((e.target as HTMLInputElement).value) } }))
        }}
        aria-label="Velocity drift / humanize {$configuratorStore.dynamics.humanize}%"
      />
      <span class="her-val">{$configuratorStore.dynamics.humanize}</span>
    </div>

    <div class="her-row">
      <div class="her-label">Timing Drag</div>
      <input
        class="her-slider"
        type="range" min={-100} max={100}
        value={$configuratorStore.dynamics.pushPull}
        oninput={(e) => {
          activePreset = null
          configuratorStore.update(s => ({ ...s, dynamics: { ...s.dynamics, pushPull: Number((e.target as HTMLInputElement).value) } }))
        }}
        aria-label="Timing drag / push-pull {$configuratorStore.dynamics.pushPull}"
      />
      <span class="her-val">{$configuratorStore.dynamics.pushPull}</span>
    </div>

    <div class="her-row">
      <div class="her-label">L.Foot Wt</div>
      <input
        class="her-slider"
        type="range" min={0} max={100}
        value={$configuratorStore.dynamics.leftFootStrength}
        oninput={(e) => configuratorStore.update(s => ({ ...s, dynamics: { ...s.dynamics, leftFootStrength: Number((e.target as HTMLInputElement).value) } }))}
        aria-label="Left foot strength {$configuratorStore.dynamics.leftFootStrength}%"
      />
      <span class="her-val">{$configuratorStore.dynamics.leftFootStrength}</span>
    </div>

    <div class="her-row" style="margin-top:4px;">
      <div class="her-label">Hit Weight</div>
      <div class="seg" style="flex:1;">
        {#each [{ v: 0, l: 'SOFT' }, { v: 1, l: 'NORMAL' }, { v: 2, l: 'HARD' }] as opt}
          <button
            type="button"
            class="seg-btn {$configuratorStore.dynamics.velocityMode === opt.v ? 'active' : ''}"
            onclick={() => configuratorStore.update(s => ({ ...s, dynamics: { ...s.dynamics, velocityMode: opt.v as 0|1|2 } }))}
          >{opt.l}</button>
        {/each}
      </div>
    </div>

    <div class="her-presets">
      {#each HE_PRESETS as p}
        <button
          type="button"
          class="her-preset {activePreset === p.name ? 'on' : ''}"
          onclick={() => applyPreset(p)}
          aria-pressed={activePreset === p.name}
        >{p.name}</button>
      {/each}
    </div>
  </div>

  <div class="mut-divider"></div>

  <!-- DOMINANT LIMB PANEL -->
  <div class="mut-section">
    <div class="mut-section-title">Dominant Limb</div>

    <div class="dl-instr-grid">
      {#each POWER_HAND_OPTIONS as opt}
        <button
          type="button"
          class="dl-instr-btn {$configuratorStore.powerHand.instrument === opt.piece ? 'on' : ''}"
          onclick={() => configuratorStore.update(s => ({ ...s, powerHand: { ...s.powerHand, instrument: opt.piece } }))}
          aria-pressed={$configuratorStore.powerHand.instrument === opt.piece}
        >{opt.name.replace(' Tip','').replace(' Right','').replace(' Left','')}</button>
      {/each}
    </div>

    <div style="margin-bottom:6px;">
      <div class="her-label" style="width:auto;margin-bottom:3px;">Subdivision</div>
      <div style="display:flex;gap:3px;flex-wrap:wrap;">
        {#each SUBDIVISIONS as sub}
          <button
            type="button"
            class="dl-instr-btn {$configuratorStore.powerHand.subdivision === sub.name ? 'on' : ''}"
            style="flex:1;min-width:0;"
            onclick={() => configuratorStore.update(s => ({ ...s, powerHand: { ...s.powerHand, subdivision: sub.name } }))}
            aria-pressed={$configuratorStore.powerHand.subdivision === sub.name}
          >{sub.name.replace(' Notes','').replace('th ','/')}</button>
        {/each}
      </div>
    </div>

    <div class="her-row">
      <div class="her-label">Intensity</div>
      <input
        class="her-slider"
        type="range" min={40} max={127}
        value={$configuratorStore.powerHand.velocity}
        oninput={(e) => configuratorStore.update(s => ({ ...s, powerHand: { ...s.powerHand, velocity: Number((e.target as HTMLInputElement).value) } }))}
        aria-label="Dominant limb velocity {$configuratorStore.powerHand.velocity}"
      />
      <span class="her-val">{$configuratorStore.powerHand.velocity}</span>
    </div>

    <div class="her-row">
      <div class="her-label">Variance</div>
      <input
        class="her-slider"
        type="range" min={0} max={100}
        value={$configuratorStore.powerHand.varianceAmount}
        oninput={(e) => configuratorStore.update(s => ({ ...s, powerHand: { ...s.powerHand, varianceAmount: Number((e.target as HTMLInputElement).value) } }))}
        aria-label="Dominant limb variance {$configuratorStore.powerHand.varianceAmount}%"
      />
      <span class="her-val">{$configuratorStore.powerHand.varianceAmount}%</span>
    </div>
  </div>

  <div class="mut-divider"></div>

  <!-- GROOVE DNA READOUT -->
  <div class="mut-section">
    <div class="mut-section-title">Groove DNA</div>

    {#each [
      { label: 'Aggression',  val: dna.aggression,  inv: false },
      { label: 'Stability',   val: dna.stability,   inv: false },
      { label: 'Syncopation', val: dna.syncopation, inv: false },
      { label: 'Human Error', val: dna.humanError,  inv: false },
      { label: 'Blast Risk',  val: dna.blastRisk,   inv: false },
    ] as row}
      <div class="dna-row">
        <div class="dna-label">{row.label}</div>
        <div class="dna-track">
          <div
            class="dna-fill {dnaFillClass(row.val, row.inv)}"
            style="width:{row.val}%;"
            role="meter"
            aria-valuenow={row.val}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="{row.label} {row.val}%"
          ></div>
        </div>
        <div class="dna-val">{row.val}</div>
      </div>
    {/each}
  </div>

  <div class="mut-divider"></div>

  <!-- MUTATION ACTIONS -->
  <div class="mut-section mut-actions">
    <div class="mut-section-title" style="font-size:8px;">Actions</div>
    <button type="button" class="mut-btn primary" onclick={mutate} disabled={!!$configuratorStore.pattern.phrase} title={$configuratorStore.pattern.phrase ? 'Phrase grooves are edited in PHRASE' : 'Create a variation while preserving core feel'}>Mutate DNA</button>
    <button type="button" class="mut-btn" onclick={tighten} title="Reduce timing and velocity variation">Tighten</button>
    <button type="button" class="mut-btn" onclick={dehumanize} title="Remove all humanization">Dehumanize</button>
    <button type="button" class="mut-btn warn" onclick={resetToBase} title="Reset pattern to original state">Reset</button>
  </div>

</div>
