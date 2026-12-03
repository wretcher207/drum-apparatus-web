<script lang="ts">
  import { configuratorStore } from '../lib/stores/configurator'
  import { MIDI_MAP_PRESETS } from '../lib/constants/midi-maps'
  import { customMidiMaps, saveCustomMidiMap } from '../lib/stores/midi-maps'
  import { KIT_GROUPS, KIT_PIECE_LABELS } from '../lib/constants/kit-pieces'
  import HwSelect from './hw/HwSelect.svelte'
  import CrtChip from './chassis/CrtChip.svelte'
  import type { KitPiece } from '../lib/types'

  let expanded = $state(false)
  const allMaps = $derived([...MIDI_MAP_PRESETS, ...$customMidiMaps])

  function saveAsPreset() {
    const name = prompt('Name this kit map:')?.trim()
    if (!name) return
    if (!saveCustomMidiMap(name, $configuratorStore.midiMap.map)) {
      alert('That name belongs to a built-in map. Pick another name.')
      return
    }
    configuratorStore.update(state => ({ ...state, midiMap: { ...state.midiMap, presetName: name } }))
  }

  function selectPreset(name: string) {
    const preset = allMaps.find(p => p.name === name)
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
  <div class="hstack" style="gap:10px;flex:1;min-width:180px;">
    <HwSelect
      value={$configuratorStore.midiMap.presetName}
      options={allMaps.map(p => ({ value: p.name, label: p.name.toUpperCase() }))}
      onChange={selectPreset}
      minWidth="180px"
    />
  </div>
  <div class="hstack" style="gap:10px;flex-wrap:wrap;white-space:nowrap;">
    <CrtChip cap="NOTES" value={noteCount} />
    <CrtChip cap="CH" value={10} />
    {#if expanded}
      <button class="btn sm" onclick={saveAsPreset}>Save as preset</button>
    {/if}
    <button class="btn sm" onclick={() => expanded = !expanded}>{expanded ? 'Close' : 'Edit Map'}</button>
  </div>
</div>

{#if expanded}
  <div style="margin-top:10px;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:4px 14px;max-height:240px;overflow-y:auto;padding:10px;background:var(--panel-deep);border-radius:var(--radius-md);">
    {#each KIT_GROUPS as group}
      {#each group.pieces as piece}
        <label class="hstack" style="justify-content:space-between;min-width:0;font-family:var(--font-sans);font-size:11px;letter-spacing:.12em;text-transform:uppercase;color:var(--ash);">
          <span style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">{KIT_PIECE_LABELS[piece]}</span>
          <input
            type="number"
            min="0"
            max="127"
            value={$configuratorStore.midiMap.map[piece]}
            oninput={(e) => updateNote(piece, parseInt((e.target as HTMLInputElement).value) || 0)}
            style="width:52px;background:var(--bg-elevated);border:1px solid var(--hairline);border-radius:var(--radius-xs);color:var(--bone);font-family:var(--font-mono);font-size:13px;text-align:center;padding:3px 4px;"
          />
        </label>
      {/each}
    {/each}
  </div>
{/if}
