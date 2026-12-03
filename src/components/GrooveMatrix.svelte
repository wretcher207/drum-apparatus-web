<script lang="ts">
  import { configuratorStore } from '../lib/stores/configurator'
  import { addCustomGroove } from '../lib/stores/library'
  import { addToSession } from '../lib/stores/session'
  import { transportStore } from '../lib/stores/transport'
  import { SUBDIVISIONS } from '../lib/constants/time-signatures'
  import { stepsToNotation } from '../lib/midi-engine'
  import type { KitPiece } from '../lib/types'
  import { matrixMode } from '../lib/stores/phrase'
  import SegSelector from './hw/SegSelector.svelte'
  import PhraseBuilder from './phrase/PhraseBuilder.svelte'

  // A phrase groove is edited in PHRASE; the grid is read-only for it
  const isPhrase = $derived(!!$configuratorStore.pattern.phrase)

  type EditMode = 'ADD' | 'REMOVE' | 'GHOST' | 'ACCENT'
  let editMode = $state<EditMode>('ADD')

  const steps = $derived($configuratorStore.timeSignature.steps)
  const events = $derived($configuratorStore.pattern.steps)
  const currentStep = $derived($transportStore.currentStep)
  const bpm = $derived($configuratorStore.bpm)
  const loopLength = $derived($configuratorStore.loopLength)

  // Dominant limb active step positions
  const dlActiveSteps = $derived.by(() => {
    const sub = SUBDIVISIONS.find(s => s.name === $configuratorStore.powerHand.subdivision)
    return new Set((sub?.steps ?? []).map(n => Math.round(n)).filter(n => n < steps))
  })

  // Beat groups: array of arrays of step indices, 4 per group
  const beatGroups = $derived.by(() => {
    const groups: number[][] = []
    for (let i = 0; i < steps; i += 4) {
      groups.push(Array.from({ length: Math.min(4, steps - i) }, (_, j) => i + j))
    }
    return groups
  })

  function isCymbalPiece(p: KitPiece): boolean {
    return p.startsWith('HH_') || p.startsWith('RIDE') || p.startsWith('CRASH')
      || p === 'BIG_CRASH' || p.startsWith('CHINA') || p === 'STACK'
      || p.startsWith('SPLASH') || p === 'BELL'
  }

  function getKickAt(step: number) {
    return events.find(e => (e.piece === 'KICK_R' || e.piece === 'KICK_L') && e.step === step)
  }
  function getSnareAt(step: number) {
    return events.find(e => e.piece === 'SNARE' && e.step === step && e.articulation !== 'ghost')
  }
  function getCymbalAt(step: number) {
    return events.find(e => isCymbalPiece(e.piece) && e.step === step)
  }
  function toggleCymbal(step: number) {
    mutateSteps(cur => {
      const i = cur.findIndex(e => e.step === step && isCymbalPiece(e.piece))
      if (i >= 0) {
        cur.splice(i, 1)
      } else {
        const piece = ($configuratorStore.pattern.cymbalPiece ?? 'HH_CLOSED_TIP') as KitPiece
        cur.push({ step, piece, velocity: 100, articulation: 'normal' })
      }
      return cur
    })
  }
  function getSnareFlamAt(step: number) {
    return events.find(e => e.piece === 'SNARE_FLAM' && e.step === step)
  }
  function getGhostAt(step: number) {
    return (
      events.find(e => e.piece === 'SNARE' && e.step === step && e.articulation === 'ghost') ||
      events.find(e => e.piece === 'SNARE_GHOST' && e.step === step)
    )
  }
  function getVelAt(step: number): number {
    const k = getKickAt(step)
    const s = getSnareAt(step)
    if (k && s) return Math.max(k.velocity, s.velocity)
    return (k ?? s)?.velocity ?? 0
  }
  function velClass(v: number) {
    if (v >= 110) return 'vhi'
    if (v <= 60) return 'vlo'
    return ''
  }

  function mutateSteps(fn: (steps: ReturnType<typeof Array.prototype.slice>) => typeof steps) {
    configuratorStore.update(state => state.pattern.phrase ? state : ({
      ...state,
      pattern: {
        ...state.pattern,
        steps: fn([...state.pattern.steps]),
        kickNotation: undefined,
        snareNotation: undefined,
      },
    }))
  }

  function toggleKick(step: number) {
    mutateSteps(cur => {
      const i = cur.findIndex(e => e.step === step && (e.piece === 'KICK_R' || e.piece === 'KICK_L'))
      if (i >= 0) cur.splice(i, 1)
      else cur.push({ step, piece: 'KICK_R' as KitPiece, velocity: 127, articulation: 'hard' })
      return cur
    })
  }

  function removeKick(step: number) {
    mutateSteps(cur => cur.filter(e => !(e.step === step && (e.piece === 'KICK_R' || e.piece === 'KICK_L'))))
  }

  function toggleSnare(step: number, velocity = 127) {
    mutateSteps(cur => {
      const i = cur.findIndex(e => e.step === step && e.piece === 'SNARE' && e.articulation !== 'ghost')
      if (i >= 0) cur.splice(i, 1)
      else cur.push({ step, piece: 'SNARE' as KitPiece, velocity, articulation: 'hard' })
      return cur
    })
  }

  function removeSnare(step: number) {
    mutateSteps(cur => cur.filter(e => !(e.step === step && e.piece === 'SNARE')))
  }

  function toggleGhost(step: number) {
    mutateSteps(cur => {
      const i = cur.findIndex(e => e.step === step && e.piece === 'SNARE' && e.articulation === 'ghost')
      if (i >= 0) cur.splice(i, 1)
      else cur.push({ step, piece: 'SNARE' as KitPiece, velocity: 35, articulation: 'ghost' })
      return cur
    })
  }

  function cycleKickVel(step: number) {
    const vels = [127, 110, 80, 45]
    mutateSteps(cur => {
      const i = cur.findIndex(e => e.step === step && (e.piece === 'KICK_R' || e.piece === 'KICK_L'))
      if (i >= 0) {
        const idx = vels.indexOf(cur[i].velocity)
        cur[i] = { ...cur[i], velocity: vels[(idx + 1) % vels.length] }
      }
      return cur
    })
  }

  function cycleSnareVel(step: number) {
    const vels = [127, 110, 80, 45]
    mutateSteps(cur => {
      const i = cur.findIndex(e => e.step === step && e.piece === 'SNARE' && e.articulation !== 'ghost')
      if (i >= 0) {
        const idx = vels.indexOf(cur[i].velocity)
        cur[i] = { ...cur[i], velocity: vels[(idx + 1) % vels.length] }
      }
      return cur
    })
  }

  function handleKick(step: number, shift: boolean) {
    if (shift) { cycleKickVel(step); return }
    if (editMode === 'REMOVE') removeKick(step)
    else if (editMode === 'ACCENT') mutateSteps(cur => {
      const ex = cur.find(e => e.step === step && (e.piece === 'KICK_R' || e.piece === 'KICK_L'))
      if (ex) ex.velocity = 127; else cur.push({ step, piece: 'KICK_R', velocity: 127, articulation: 'hard' })
      return cur
    })
    else toggleKick(step)
  }

  function handleSnare(step: number, shift: boolean) {
    if (shift) { cycleSnareVel(step); return }
    if (editMode === 'GHOST') toggleGhost(step)
    else if (editMode === 'REMOVE') removeSnare(step)
    else if (editMode === 'ACCENT') mutateSteps(cur => {
      const ex = cur.find(e => e.step === step && e.piece === 'SNARE' && e.articulation !== 'ghost')
      if (ex) ex.velocity = 127; else cur.push({ step, piece: 'SNARE', velocity: 127, articulation: 'hard' })
      return cur
    })
    else toggleSnare(step)
  }

  // Turn a phrase groove into a plain one-bar groove. The phrase is lost.
  function flatten() {
    if (!confirm('Flatten to grid? Bar 1 becomes an editable groove and the phrase is removed.')) return
    configuratorStore.update(s => ({
      ...s,
      pattern: { name: s.pattern.name, category: 'CUSTOM', steps: s.pattern.steps },
    }))
  }

  function clearAll() {
    if (isPhrase) return
    if (!confirm('Clear all steps?')) return
    configuratorStore.update(s => ({
      ...s,
      pattern: { ...s.pattern, steps: [], kickNotation: undefined, snareNotation: undefined },
    }))
  }

  function saveCustom() {
    if (isPhrase) return
    const name = prompt('Name this groove:')
    if (!name) return
    const state = $configuratorStore
    const { kick, snare } = stepsToNotation(state.pattern.steps, state.timeSignature.steps)
    addCustomGroove({ name, kick, snare })
  }

  // Notation display for overlay hints
  const notation = $derived.by(() => stepsToNotation($configuratorStore.pattern.steps, steps))
</script>

<div class="gm-wrap">
  <!-- Header -->
  <div class="gm-header">
    <div style="min-width:0;">
      <div class="gm-pattern-name">{$configuratorStore.pattern.name}</div>
      <div class="gm-meta-row">
        {$configuratorStore.pattern.category} · {steps} STEPS · {bpm} BPM
        · {loopLength} {loopLength === 1 ? 'BAR' : 'BARS'} LOOP
        · {$configuratorStore.timeSignature.name.split(' ')[0]}
      </div>
    </div>
    <div style="display:flex;gap:5px;flex-shrink:0;flex-wrap:wrap;align-items:center;">
      <SegSelector
        value={$matrixMode}
        options={[{ value: 'GRID', label: 'GRID' }, { value: 'PHRASE', label: 'PHRASE' }]}
        onChange={(v) => matrixMode.set(v)}
      />
      {#if $matrixMode === 'GRID'}
        <button type="button" class="btn sm" onclick={saveCustom} disabled={isPhrase}>Save</button>
      {/if}
      <button type="button" class="btn sm primary" onclick={() => addToSession()}>+ Queue</button>
      {#if $matrixMode === 'GRID'}
        <button type="button" class="btn sm warn" onclick={clearAll} disabled={isPhrase}>Clear</button>
      {/if}
    </div>
  </div>

  {#if $matrixMode === 'PHRASE'}
    <PhraseBuilder />
  {:else}

  {#if isPhrase}
    <div class="pb-notice" role="status">
      <span>This groove is a phrase. Edit it in PHRASE.</span>
      <button type="button" class="btn sm" onclick={flatten}>Flatten to grid</button>
    </div>
  {/if}

  <!-- Edit mode toolbar -->
  <div class="edit-toolbar">
    <span style="font-family:var(--font-sans);font-size:9px;letter-spacing:0.18em;text-transform:uppercase;color:var(--ash-dead);margin-right:2px;">MODE</span>
    {#each (['ADD', 'REMOVE', 'GHOST', 'ACCENT'] as const) as mode}
      <button
        type="button"
        class="edit-mode-btn {editMode === mode ? 'on' : ''}"
        onclick={() => editMode = mode}
        aria-pressed={editMode === mode}
      >{mode}</button>
    {/each}
    <span style="margin-left:auto;font-family:var(--font-mono);font-size:9px;color:var(--ash-dead);letter-spacing:0.04em;">shift+click=vel</span>
  </div>

  <!-- Visual Matrix -->
  <div class="gm-grid-outer">
    <div class="gm-grid">

      <!-- Step numbers -->
      <div class="gm-stepnums">
        {#each beatGroups as group, gi}
          {#if gi > 0}<div class="gm-barsep-num"></div>{/if}
          {#each group as step}
            <div class="gm-stepnum {step % 4 === 0 ? 'beat' : ''} {step === 0 ? 'bar1' : ''}">{step + 1}</div>
          {/each}
        {/each}
      </div>

      <!-- KICK lane -->
      <div class="gm-lane-row" role="row" aria-label="Kick drum lane">
        <div class="gm-lane-label" aria-hidden="true">K</div>
        <div class="gm-cells">
          {#each beatGroups as group, gi}
            {#if gi > 0}<div class="gm-barsep" style="height:28px;"></div>{/if}
            <div class="gm-beat-group">
              {#each group as step}
                {@const ev = getKickAt(step)}
                {@const vc = ev ? velClass(ev.velocity) : ''}
                <div
                  class="gm-cell gm-cell-k {ev ? 'on' : ''} {vc} {currentStep === step ? 'playing' : ''}"
                  role="button"
                  tabindex="0"
                  aria-label="Kick step {step + 1} {ev ? 'active vel ' + ev.velocity : 'empty'}"
                  aria-pressed={!!ev}
                  onclick={(e) => handleKick(step, e.shiftKey)}
                  onkeydown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handleKick(step, e.shiftKey) } }}
                ></div>
              {/each}
            </div>
          {/each}
        </div>
      </div>

      <!-- SNARE lane -->
      <div class="gm-lane-row" style="margin-top:2px;" role="row" aria-label="Snare drum lane">
        <div class="gm-lane-label" aria-hidden="true">S</div>
        <div class="gm-cells">
          {#each beatGroups as group, gi}
            {#if gi > 0}<div class="gm-barsep" style="height:20px;"></div>{/if}
            <div class="gm-beat-group">
              {#each group as step}
                {@const ev = getSnareAt(step)}
                {@const isFlam = !!getSnareFlamAt(step)}
                {@const vc = ev ? velClass(ev.velocity) : ''}
                <div
                  class="gm-cell gm-cell-s {ev ? 'on' : ''} {vc} {isFlam ? 'flam' : ''} {currentStep === step ? 'playing' : ''}"
                  role="button"
                  tabindex="0"
                  aria-label="Snare step {step + 1} {ev ? 'active' : 'empty'}"
                  aria-pressed={!!ev}
                  onclick={(e) => handleSnare(step, e.shiftKey)}
                  onkeydown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handleSnare(step, e.shiftKey) } }}
                ></div>
              {/each}
            </div>
          {/each}
        </div>
      </div>

      <!-- CYMBAL lane -->
      <div class="gm-lane-row" style="margin-top:2px;" role="row" aria-label="Cymbal lane">
        <div class="gm-lane-label" aria-hidden="true">C</div>
        <div class="gm-cells">
          {#each beatGroups as group, gi}
            {#if gi > 0}<div class="gm-barsep" style="height:18px;"></div>{/if}
            <div class="gm-beat-group">
              {#each group as step}
                {@const ev = getCymbalAt(step)}
                <div
                  class="gm-cell gm-cell-c {ev ? 'on' : ''} {currentStep === step ? 'playing' : ''}"
                  role="button"
                  tabindex="0"
                  aria-label="Cymbal step {step + 1} {ev ? 'active ' + ev.piece : 'empty'}"
                  aria-pressed={!!ev}
                  onclick={() => toggleCymbal(step)}
                  onkeydown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggleCymbal(step) } }}
                ></div>
              {/each}
            </div>
          {/each}
        </div>
      </div>

      <!-- GHOST lane -->
      <div class="gm-lane-row" style="margin-top:2px;" role="row" aria-label="Ghost notes lane">
        <div class="gm-lane-label" style="font-size:8px;" aria-hidden="true">G</div>
        <div class="gm-cells">
          {#each beatGroups as group, gi}
            {#if gi > 0}<div class="gm-barsep" style="height:12px;"></div>{/if}
            <div class="gm-beat-group">
              {#each group as step}
                {@const ev = getGhostAt(step)}
                <div
                  class="gm-cell gm-cell-g {ev ? 'on' : ''}"
                  role="button"
                  tabindex="0"
                  aria-label="Ghost step {step + 1} {ev ? 'active' : 'empty'}"
                  aria-pressed={!!ev}
                  onclick={() => toggleGhost(step)}
                  onkeydown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggleGhost(step) } }}
                ></div>
              {/each}
            </div>
          {/each}
        </div>
      </div>

      <!-- DOMINANT LIMB lane -->
      <div class="gm-lane-row" style="margin-top:2px;" role="row" aria-label="Dominant limb lane">
        <div class="gm-lane-label" style="font-size:7px;line-height:1;" aria-hidden="true">DL</div>
        <div class="gm-cells" aria-hidden="true">
          {#each beatGroups as group, gi}
            {#if gi > 0}<div class="gm-barsep" style="height:8px;"></div>{/if}
            <div class="gm-beat-group">
              {#each group as step}
                <div class="gm-cell gm-cell-dl {dlActiveSteps.has(step) ? 'on' : ''}"></div>
              {/each}
            </div>
          {/each}
        </div>
      </div>

      <!-- VELOCITY bars -->
      <div class="gm-vel-row" aria-hidden="true">
        {#each beatGroups as group, gi}
          {#if gi > 0}<div style="width:9px;flex-shrink:0;"></div>{/if}
          {#each group as step}
            {@const vel = getVelAt(step)}
            {@const active = vel > 0}
            {@const vc = active ? velClass(vel) : ''}
            {@const h = active ? Math.max(2, Math.round((vel / 127) * 12)) : 2}
            <div
              class="gm-vel-bar {active ? 'on' : ''} {vc}"
              style="height:{h}px;"
              title="Step {step + 1} vel {vel}"
            ></div>
          {/each}
        {/each}
      </div>

    </div>
  </div>

  <!-- Overlay inputs -->
  <div class="overlay-section">
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
      <div>
        <div class="lbl-row" style="margin-bottom:4px;">+ KICK OVERLAY</div>
        <input
          class="overlay-input"
          value={$configuratorStore.overlay.kick}
          placeholder="K--K-- (16 steps)"
          maxlength={32}
          oninput={(e) => configuratorStore.update(s => ({
            ...s, overlay: { ...s.overlay, kick: (e.target as HTMLInputElement).value.toUpperCase() }
          }))}
          aria-label="Kick overlay notation"
        />
      </div>
      <div>
        <div class="lbl-row" style="margin-bottom:4px;">+ SNARE OVERLAY</div>
        <input
          class="overlay-input"
          value={$configuratorStore.overlay.snare}
          placeholder="--s--s-- (16 steps)"
          maxlength={32}
          oninput={(e) => configuratorStore.update(s => ({
            ...s, overlay: { ...s.overlay, snare: (e.target as HTMLInputElement).value.toUpperCase() }
          }))}
          aria-label="Snare overlay notation"
        />
      </div>
    </div>
    {#if $configuratorStore.overlay.kick || $configuratorStore.overlay.snare}
      <button
        type="button"
        class="btn sm warn"
        style="margin-top:6px;"
        onclick={() => configuratorStore.update(s => ({ ...s, overlay: { kick: '', snare: '' } }))}
      >Clear Overlays</button>
    {/if}
    <div style="margin-top:6px;font-family:var(--font-mono);font-size:9px;color:var(--ash-dead);letter-spacing:0.04em;">
      K=hard k=soft S=snare s=soft g=ghost f=flam -=rest
    </div>
  </div>

  {/if}
</div>
