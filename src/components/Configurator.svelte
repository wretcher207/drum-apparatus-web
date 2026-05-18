<script lang="ts">
  import { configuratorStore } from '../lib/stores/configurator'
  import { TIME_SIGNATURES, SUBDIVISIONS } from '../lib/constants/time-signatures'
  import { POWER_HAND_OPTIONS } from '../lib/constants/power-hand'
  import MidiMapEditor from './MidiMapEditor.svelte'
  import Knob from './hw/Knob.svelte'
  import SegSelector from './hw/SegSelector.svelte'
  import HwSelect from './hw/HwSelect.svelte'
  import LED from './chassis/LED.svelte'
  import CrtChip from './chassis/CrtChip.svelte'
  import type { VelocityMode, KitPiece } from '../lib/types'

  const TOM_OPTIONS: KitPiece[] = ['TOM_1', 'TOM_2', 'TOM_3', 'TOM_4']

  const tsShort = $derived($configuratorStore.timeSignature.name.split(' ')[0])
</script>

<!-- Time & Length -->
<div class="sub-panel">
  <div class="sub-title">
    Time &amp; Length
    <CrtChip cap="SIG" value={tsShort} />
  </div>
  <div style="display:flex;gap:18px;align-items:flex-end;justify-content:space-between;flex-wrap:wrap;">
    <Knob
      label="BPM"
      value={$configuratorStore.bpm}
      min={60}
      max={300}
      step={1}
      size="lg"
      onChange={(v) => configuratorStore.update(s => ({ ...s, bpm: v }))}
    />
    <div class="vstack" style="flex:1;min-width:240px;gap:10px;">
      <SegSelector
        label="LOOP LENGTH"
        value={$configuratorStore.loopLength}
        options={[1,2,4,8].map(n => ({ value: n, label: `${n} BAR` }))}
        onChange={(v) => configuratorStore.update(s => ({ ...s, loopLength: v }))}
      />
      <SegSelector
        label="SIGNATURE"
        value={$configuratorStore.timeSignature.name}
        options={TIME_SIGNATURES.map(t => ({ value: t.name, label: t.name.split(' ')[0] }))}
        onChange={(v) => {
          const ts = TIME_SIGNATURES.find(t => t.name === v)
          if (ts) configuratorStore.update(s => ({ ...s, timeSignature: ts }))
        }}
      />
    </div>
  </div>
</div>

<!-- Power Hand + Dynamics -->
<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
  <div class="sub-panel" style="margin-bottom:0;">
    <div class="sub-title">Power Hand</div>
    <div class="vstack" style="gap:6px;margin-bottom:10px;">
      <HwSelect
        value={$configuratorStore.powerHand.instrument}
        options={POWER_HAND_OPTIONS.map(o => ({ value: o.piece, label: o.name }))}
        onChange={(v) => configuratorStore.update(s => ({ ...s, powerHand: { ...s.powerHand, instrument: v as KitPiece } }))}
      />
      <HwSelect
        value={$configuratorStore.powerHand.subdivision}
        options={SUBDIVISIONS.map(sub => ({ value: sub.name, label: sub.name }))}
        onChange={(v) => configuratorStore.update(s => ({ ...s, powerHand: { ...s.powerHand, subdivision: v } }))}
      />
    </div>
    <div style="display:flex;gap:14px;justify-content:space-around;">
      <Knob
        label="Velocity"
        value={$configuratorStore.powerHand.velocity}
        min={40}
        max={127}
        size="sm"
        onChange={(v) => configuratorStore.update(s => ({ ...s, powerHand: { ...s.powerHand, velocity: v } }))}
      />
      <Knob
        label="Variance"
        unit="%"
        value={$configuratorStore.powerHand.varianceAmount}
        min={0}
        max={100}
        size="sm"
        onChange={(v) => configuratorStore.update(s => ({ ...s, powerHand: { ...s.powerHand, varianceAmount: v } }))}
      />
    </div>
  </div>

  <div class="sub-panel" style="margin-bottom:0;">
    <div class="sub-title">Dynamics</div>
    <div style="display:flex;gap:14px;justify-content:space-around;">
      <Knob
        label="Humanize"
        unit="%"
        value={$configuratorStore.dynamics.humanize}
        min={0}
        max={100}
        size="sm"
        onChange={(v) => configuratorStore.update(s => ({ ...s, dynamics: { ...s.dynamics, humanize: v } }))}
      />
      <Knob
        label="Push/Pull"
        value={$configuratorStore.dynamics.pushPull}
        min={-100}
        max={100}
        size="sm"
        onChange={(v) => configuratorStore.update(s => ({ ...s, dynamics: { ...s.dynamics, pushPull: v } }))}
      />
      <Knob
        label="L.Foot"
        unit="%"
        value={$configuratorStore.dynamics.leftFootStrength}
        min={0}
        max={100}
        size="sm"
        onChange={(v) => configuratorStore.update(s => ({ ...s, dynamics: { ...s.dynamics, leftFootStrength: v } }))}
      />
    </div>
    <div style="margin-top:10px;display:flex;justify-content:center;">
      <SegSelector
        value={$configuratorStore.dynamics.velocityMode}
        options={[{value:0,label:'SOFT'},{value:1,label:'NORMAL'},{value:2,label:'HARD'}]}
        onChange={(v) => configuratorStore.update(s => ({ ...s, dynamics: { ...s.dynamics, velocityMode: v as VelocityMode } }))}
      />
    </div>
  </div>
</div>

<!-- Auto-fill -->
<div class="sub-panel" style="margin-top:8px;">
  <div class="sub-title">
    Auto-Fill
    <span class="hstack">
      <LED mode={$configuratorStore.fill.enabled ? 'active' : 'off'} size={8} />
      <span class="lbl-row">{$configuratorStore.fill.enabled ? 'ARMED · FINAL BAR' : 'BYPASSED'}</span>
    </span>
  </div>
  <div style="display:grid;grid-template-columns:auto 1fr auto;gap:18px;align-items:center;">
    <Knob
      label="Fill Vel"
      value={$configuratorStore.fill.velocity}
      min={1}
      max={127}
      size="sm"
      onChange={(v) => configuratorStore.update(s => ({ ...s, fill: { ...s.fill, velocity: v } }))}
    />

    <div class="vstack" style="gap:10px;">
      <div class="tom-leds">
        {#each TOM_OPTIONS as tom}
          {@const active = $configuratorStore.fill.toms.includes(tom)}
          <button type="button" class="tom-led" onclick={() => {
            const toms = active
              ? $configuratorStore.fill.toms.filter(t => t !== tom)
              : [...$configuratorStore.fill.toms, tom]
            configuratorStore.update(s => ({ ...s, fill: { ...s.fill, toms } }))
          }}>
            <LED mode={active ? 'active' : 'off'} size={8} />
            <span class="lbl-row">{tom.replace('TOM_', 'T')}</span>
          </button>
        {/each}
      </div>
      <div class="hstack" style="gap:10px;flex-wrap:wrap;">
        <HwSelect
          value={$configuratorStore.fill.direction}
          options={[
            {value:'descending',label:'DESCENDING'},
            {value:'ascending',label:'ASCENDING'},
            {value:'alternating',label:'ALTERNATING'},
          ]}
          onChange={(v) => configuratorStore.update(s => ({ ...s, fill: { ...s.fill, direction: v as any } }))}
        />
        <SegSelector
          value={$configuratorStore.fill.length}
          options={[2,4,8].map(n => ({ value: n, label: `${n}` }))}
          onChange={(v) => configuratorStore.update(s => ({ ...s, fill: { ...s.fill, length: v as any } }))}
        />
        <span class="lbl-row">STEPS</span>
      </div>
    </div>

    <div class="knob-group">
      <button type="button" class="seg" onclick={() => configuratorStore.update(s => ({ ...s, fill: { ...s.fill, enabled: !s.fill.enabled } }))} style="cursor:pointer;">
        <span class="seg-btn {$configuratorStore.fill.enabled ? 'active' : ''}">{$configuratorStore.fill.enabled ? 'ON' : 'OFF'}</span>
      </button>
      <div class="knob-label">Engage</div>
    </div>
  </div>
</div>

<!-- Kick & Snare Overlays -->
<div class="sub-panel" style="margin-top:8px;">
  <div class="sub-title">
    <span class="hstack">
      <LED mode={$configuratorStore.overlay.kick || $configuratorStore.overlay.snare ? 'active' : 'off'} size={8} />
      <span class="lbl-row">{$configuratorStore.overlay.kick || $configuratorStore.overlay.snare ? 'ACTIVE · OVERLAYING' : 'KICK &amp; SNARE OVERLAY'}</span>
    </span>
  </div>
  <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:8px;">
    <div class="vstack" style="gap:6px;">
      <div class="lbl-row" style="font-size:11px;letter-spacing:.15em;">+ KICK</div>
      <input
        class="overlay-input"
        value={$configuratorStore.overlay.kick}
        placeholder="e.g. K--K-- (16 steps)"
        maxlength={32}
        oninput={(e) => configuratorStore.update(s => ({ ...s, overlay: { ...s.overlay, kick: (e.target as HTMLInputElement).value.toUpperCase() } }))}
      />
      <div style="font-size:10px;color:var(--color-crt-off);font-family:'JetBrains Mono',monospace;letter-spacing:.05em;">
        K = hard vel · k = soft vel · - = space
      </div>
    </div>
    <div class="vstack" style="gap:6px;">
      <div class="lbl-row" style="font-size:11px;letter-spacing:.15em;">+ SNARE</div>
      <input
        class="overlay-input"
        value={$configuratorStore.overlay.snare}
        placeholder="e.g. --s--s-- (16 steps)"
        maxlength={32}
        oninput={(e) => configuratorStore.update(s => ({ ...s, overlay: { ...s.overlay, snare: (e.target as HTMLInputElement).value.toUpperCase() } }))}
      />
      <div style="font-size:10px;color:var(--color-crt-off);font-family:'JetBrains Mono',monospace;letter-spacing:.05em;">
        S = hard vel · s = soft vel · - = space
      </div>
    </div>
  </div>
  {#if $configuratorStore.overlay.kick || $configuratorStore.overlay.snare}
    <button
      type="button"
      class="btn sm"
      style="margin-top:8px;"
      onclick={() => configuratorStore.update(s => ({ ...s, overlay: { kick: '', snare: '' } }))}
    >
      Clear Overlays
    </button>
  {/if}
</div>

<!-- MIDI Map -->
<div class="sub-panel" style="margin-top:8px;">
  <MidiMapEditor />
</div>
