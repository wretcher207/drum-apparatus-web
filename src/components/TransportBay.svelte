<script lang="ts">
  import { configuratorStore, getConfigSnapshot } from '../lib/stores/configurator'
  import { sessionStore, addToSession, removeFromSession, clearSession } from '../lib/stores/session'
  import { transportStore } from '../lib/stores/transport'
  import { startTransport, stopTransport } from '../lib/audio/scheduler'
  import { exportSession, exportSingle } from '../lib/midi-engine'
  import { isRegistered, trialExportsRemaining, consumeTrialExport } from '../lib/license/gate'
  import { MIDI_MAP_PRESETS } from '../lib/constants/midi-maps'
  import { TIME_SIGNATURES } from '../lib/constants/time-signatures'
  import type { KitPiece } from '../lib/types'

  let { onUpgradeRequest }: { onUpgradeRequest: () => void } = $props()

  let exporting = $state(false)
  let exportStatus = $state('')
  let bpmEditing = $state(false)
  let bpmInputVal = $state('')
  let trialTick = $state(0)

  const playing = $derived($transportStore.playing)
  const config = $derived($configuratorStore)
  const items = $derived($sessionStore.items)
  const remaining = $derived.by(() => { trialTick; return trialExportsRemaining() })

  const BPM_PRESETS = [80, 100, 120, 140, 160, 180]
  const LOOP_OPTIONS = [1, 2, 4, 8]

  async function togglePlay() {
    if (playing) {
      stopTransport()
    } else {
      await startTransport()
    }
  }

  function startBpmEdit() {
    bpmInputVal = String(config.bpm)
    bpmEditing = true
  }

  function commitBpm(val: string) {
    const n = parseInt(val, 10)
    if (!isNaN(n) && n >= 40 && n <= 300) {
      configuratorStore.update(s => ({ ...s, bpm: n }))
    }
    bpmEditing = false
  }

  async function printMidi() {
    if (!$isRegistered && remaining <= 0) { onUpgradeRequest(); return }
    if (!consumeTrialExport()) { onUpgradeRequest(); return }
    trialTick++
    exporting = true
    exportStatus = 'Generating Groove…'
    try {
      await new Promise(r => setTimeout(r, 120))
      exportStatus = 'Writing Velocity Map…'
      await new Promise(r => setTimeout(r, 100))
      exportStatus = 'Packaging Human Error…'
      if (items.length === 0) {
        const snap = getConfigSnapshot()
        const item = { id: crypto.randomUUID(), label: snap.pattern.name, config: snap }
        const blob = exportSingle(item)
        await new Promise(r => setTimeout(r, 80))
        exportStatus = 'MIDI Ready ↓'
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = `${snap.pattern.name.replace(/[^a-z0-9-_]/gi, '-').toLowerCase()}.mid`
        a.click()
        URL.revokeObjectURL(url)
      } else {
        const blob = await exportSession(items)
        await new Promise(r => setTimeout(r, 80))
        exportStatus = 'MIDI Ready ↓'
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = 'drum-apparatus-session.zip'
        a.click()
        URL.revokeObjectURL(url)
      }
      setTimeout(() => { exportStatus = '' }, 2200)
    } finally {
      exporting = false
    }
  }

  const TOM_OPTIONS: KitPiece[] = ['TOM_1', 'TOM_2', 'TOM_3', 'TOM_4']
</script>

<!-- Play Transport -->
<div class="tb-section">
  <div class="tb-section-label">Transport</div>
  <div style="display:flex;align-items:center;gap:12px;">
    <button
      type="button"
      class="play-btn {playing ? 'playing' : ''}"
      onclick={togglePlay}
      aria-label={playing ? 'Stop playback' : 'Start playback'}
      aria-pressed={playing}
    >
      {playing ? '■' : '▶'}
    </button>
    <div style="flex:1;">
      <div style="font-family:'JetBrains Mono',monospace;font-size:9px;color:var(--ash-dim);letter-spacing:0.04em;margin-bottom:3px;">
        {playing ? 'PLAYBACK ACTIVE' : 'STOPPED'}
      </div>
      <div style="font-family:'JetBrains Mono',monospace;font-size:9px;color:var(--ash-dead);letter-spacing:0.04em;">
        {config.bpm} BPM · {config.timeSignature.name.split(' ')[0]}
      </div>
    </div>
  </div>
</div>

<!-- BPM -->
<div class="tb-section">
  <div class="tb-section-label">BPM</div>
  {#if bpmEditing}
    <input
      class="bpm-input"
      bind:value={bpmInputVal}
      type="number"
      min={40}
      max={300}
      onblur={() => commitBpm(bpmInputVal)}
      onkeydown={(e) => { if (e.key === 'Enter') commitBpm(bpmInputVal); if (e.key === 'Escape') bpmEditing = false }}
      aria-label="BPM value"
    />
  {:else}
    <div
      class="bpm-display"
      role="button"
      tabindex="0"
      onclick={startBpmEdit}
      onkeydown={(e) => e.key === 'Enter' && startBpmEdit()}
      title="Click to edit BPM"
      aria-label="Current BPM: {config.bpm}, click to edit"
    >{config.bpm}</div>
  {/if}
  <div class="bpm-presets">
    {#each BPM_PRESETS as preset}
      <button
        type="button"
        class="bpm-preset {config.bpm === preset ? 'on' : ''}"
        onclick={() => configuratorStore.update(s => ({ ...s, bpm: preset }))}
        aria-label="Set BPM to {preset}"
      >{preset}</button>
    {/each}
  </div>
</div>

<!-- Loop Length -->
<div class="tb-section">
  <div class="tb-section-label">Loop Length</div>
  <div class="loop-btns">
    {#each LOOP_OPTIONS as n}
      <button
        type="button"
        class="loop-btn {config.loopLength === n ? 'on' : ''}"
        onclick={() => configuratorStore.update(s => ({ ...s, loopLength: n }))}
        aria-label="{n} bar{n === 1 ? '' : 's'}"
        aria-pressed={config.loopLength === n}
      >{n} {n === 1 ? 'BAR' : 'BARS'}</button>
    {/each}
  </div>
</div>

<!-- Time Signature -->
<div class="tb-section">
  <div class="tb-section-label">Signature</div>
  <div style="display:flex;gap:3px;flex-wrap:wrap;">
    {#each TIME_SIGNATURES as ts}
      <button
        type="button"
        class="loop-btn {config.timeSignature.name === ts.name ? 'on' : ''}"
        style="flex:none;padding:5px 8px;"
        onclick={() => configuratorStore.update(s => ({ ...s, timeSignature: ts }))}
        aria-pressed={config.timeSignature.name === ts.name}
      >{ts.name.split(' ')[0]}</button>
    {/each}
  </div>
</div>

<!-- Auto-Fill (compact) -->
<div class="tb-section">
  <div class="tb-section-label" style="display:flex;align-items:center;justify-content:space-between;">
    <span>Auto-Fill</span>
    <button
      type="button"
      class="loop-btn {config.fill.enabled ? 'on' : ''}"
      style="flex:none;padding:3px 8px;font-size:9px;"
      onclick={() => configuratorStore.update(s => ({ ...s, fill: { ...s.fill, enabled: !s.fill.enabled } }))}
      aria-pressed={config.fill.enabled}
    >{config.fill.enabled ? 'ARMED' : 'OFF'}</button>
  </div>
  {#if config.fill.enabled}
    <div style="display:flex;gap:6px;margin-top:6px;flex-wrap:wrap;align-items:center;">
      <div class="tom-leds">
        {#each TOM_OPTIONS as tom}
          {@const active = config.fill.toms.includes(tom)}
          <button
            type="button"
            class="tom-led"
            onclick={() => {
              const toms = active
                ? config.fill.toms.filter(t => t !== tom)
                : [...config.fill.toms, tom]
              configuratorStore.update(s => ({ ...s, fill: { ...s.fill, toms } }))
            }}
            aria-label="{tom} {active ? 'active' : 'inactive'}"
            aria-pressed={active}
          >
            <div class="led {active ? 'on' : ''}"></div>
            <span class="lbl-row" style="font-size:8px;">{tom.replace('TOM_', 'T')}</span>
          </button>
        {/each}
      </div>
      <div class="seg" style="margin-left:auto;">
        {#each [2,4,8] as n}
          <button
            type="button"
            class="seg-btn {config.fill.length === n ? 'active' : ''}"
            onclick={() => configuratorStore.update(s => ({ ...s, fill: { ...s.fill, length: n as 2|4|8 } }))}
          >{n}</button>
        {/each}
      </div>
    </div>
  {/if}
</div>

<!-- MIDI Map -->
<div class="tb-section">
  <div class="tb-section-label">MIDI Map</div>
  <div class="hw-select-wrap" style="width:100%;">
    <select
      value={config.midiMap.presetName}
      onchange={(e) => {
        const preset = MIDI_MAP_PRESETS.find(p => p.name === (e.target as HTMLSelectElement).value)
        if (preset) configuratorStore.update(s => ({ ...s, midiMap: { presetName: preset.name, map: { ...preset.map } } }))
      }}
      aria-label="MIDI map preset"
    >
      {#each MIDI_MAP_PRESETS as preset}
        <option value={preset.name}>{preset.name}</option>
      {/each}
    </select>
  </div>
</div>

<!-- Pattern Chamber (Queue) -->
<div class="tb-section" style="flex:1;padding-bottom:8px;">
  <div class="tb-section-label" style="display:flex;align-items:center;justify-content:space-between;">
    <span>Pattern Chamber</span>
    <div style="display:flex;gap:4px;">
      <button type="button" class="btn sm" onclick={() => addToSession()}>+ Add</button>
      {#if items.length > 0}
        <button type="button" class="btn sm warn" onclick={clearSession}>Clear</button>
      {/if}
    </div>
  </div>
  {#if items.length === 0}
    <div class="chamber-empty">NO PATTERNS QUEUED</div>
  {:else}
    {#each items as item, idx}
      <div
        class="chamber-item"
        role="button"
        tabindex="0"
        onclick={() => configuratorStore.set(structuredClone(item.config))}
        onkeydown={(e) => e.key === 'Enter' && configuratorStore.set(structuredClone(item.config))}
        aria-label="Load pattern: {item.label}"
      >
        <span class="chamber-item-idx">{idx + 1}</span>
        <span class="chamber-item-label" title={item.label}>{item.label}</span>
        <button
          type="button"
          class="icon-btn"
          onclick={async (e) => {
            e.stopPropagation()
            const blob = await exportSingle(item)
            const url = URL.createObjectURL(blob)
            const a = document.createElement('a')
            a.href = url; a.download = `${item.label.replace(/\s+/g,'-')}.mid`; a.click()
            URL.revokeObjectURL(url)
          }}
          aria-label="Export {item.label}"
          title="Export single MIDI"
        >↓</button>
        <button
          type="button"
          class="icon-btn warn"
          onclick={(e) => { e.stopPropagation(); removeFromSession(item.id) }}
          aria-label="Remove {item.label} from queue"
        >✕</button>
      </div>
    {/each}
  {/if}
</div>

<!-- Export MIDI -->
<div class="tb-section" style="border-bottom:none;">
  {#if !$isRegistered}
    <div style="font-family:'JetBrains Mono',monospace;font-size:9px;color:var(--ash-dim);text-align:center;margin-bottom:6px;letter-spacing:0.04em;">
      TRIAL · {remaining} EXPORT{remaining === 1 ? '' : 'S'} LEFT
    </div>
  {/if}
  <button
    type="button"
    class="print-btn"
    onclick={printMidi}
    disabled={exporting}
    aria-label={items.length === 0 ? 'Export current pattern as MIDI' : `Export ${items.length} queued pattern${items.length === 1 ? '' : 's'} as MIDI`}
  >
    <span style="opacity:{exporting ? 0.6 : 1}">⬇</span>
    {#if exporting}
      {exportStatus || 'Exporting…'}
    {:else if items.length === 0}
      Export Current Pattern
    {:else}
      Export MIDI · {items.length} Pattern{items.length === 1 ? '' : 's'}
    {/if}
  </button>
  {#if exportStatus && !exporting}
    <div class="export-status">{exportStatus}</div>
  {/if}
</div>
