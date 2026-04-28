<script lang="ts">
  import { configuratorStore } from '../lib/stores/configurator'
  import { MIDI_MAP_PRESETS } from '../lib/constants/midi-maps'
  import { KIT_GROUPS, KIT_PIECE_LABELS } from '../lib/constants/kit-pieces'
  import HwSelect from './hw/HwSelect.svelte'
  import CrtChip from './chassis/CrtChip.svelte'
  import type { KitPiece } from '../lib/types'

  let expanded = $state(false)

  function selectPreset(name: string) {
    const preset = MIDI_MAP_PRESETS.find(p => p.name === name)
    if (!preset) return
    configuratorStore.update(state => ({ ...state, midiMap: { presetName: preset.name, map: { ...preset.map } } }))
  }

  function updateNote(piece: KitPiece, value: number) {
    configuratorStore.update(state => ({
      ...state,
      midiMap: { ...state.midiMap, map: { ...state.midiMap.map, [piece]: Math.max(0, Math.min(127, value)) } },
    }))
  }

  const noteCount = $derived(Object.keys($configuratorStore.midiMap.map).length)
</script>

<div class="hstack" style="justify-content:space-between;flex-wrap:wrap;gap:10px;">
  <div class="hstack" style="gap:10px;flex:1;min-width:240px;">
    <span class="lbl-row">MIDI MAP</span>
    <HwSelect
      value={$configuratorStore.midiMap.presetName}
      options={MIDI_MAP_PRESETS.map(p => ({ value: p.name, label: p.name.toUpperCase() }))}
      onChange={selectPreset}
      minWidth="180px"
    />
  </div>
  <div class="hstack" style="gap:10px;">
    <CrtChip cap="NOTES" value={noteCount} />
    <CrtChip cap="CH" value={10} />
    <button class="btn sm" onclick={() => expanded = !expanded}>{expanded ? 'Close' : 'Edit Map'}</button>
  </div>
</div>

{#if expanded}
  <div style="margin-top:10px;display:grid;grid-template-columns:1fr 1fr;gap:4px 14px;max-height:240px;overflow-y:auto;padding:8px;background:#0a0a0a;box-shadow:inset 0 3px 8px rgba(0,0,0,.7);">
    {#each KIT_GROUPS as group}
      {#each group.pieces as piece}
        <label class="hstack" style="justify-content:space-between;font-family:'Barlow Condensed',sans-serif;font-size:11px;letter-spacing:.12em;text-transform:uppercase;color:var(--color-text-muted);">
          <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">{KIT_PIECE_LABELS[piece]}</span>
          <input
            type="number"
            min="0"
            max="127"
            value={$configuratorStore.midiMap.map[piece]}
            oninput={(e) => updateNote(piece, parseInt((e.target as HTMLInputElement).value) || 0)}
            style="width:48px;background:#050f05;border:1px solid var(--color-crt-trim);color:var(--color-crt-on);font-family:'VT323',monospace;font-size:14px;text-align:center;padding:2px 4px;text-shadow:0 0 3px var(--color-crt-on);"
          />
        </label>
      {/each}
    {/each}
  </div>
{/if}
