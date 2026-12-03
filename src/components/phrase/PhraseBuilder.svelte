<script lang="ts">
  import { untrack } from 'svelte'
  import { configuratorStore, loadPhrase } from '../../lib/stores/configurator'
  import { transportStore } from '../../lib/stores/transport'
  import { addCustomPhrase } from '../../lib/stores/library'
  import {
    phraseStore, addLane, readout, rerollSeed, selectBlock, setReset, setShortForm, MAX_LANES, type EditMode,
  } from '../../lib/stores/phrase'
  import { compilePhrase, layoutBlocks, phraseFile } from '../../lib/phrase'
  import type { Phrase } from '../../lib/types'
  import SegSelector from '../hw/SegSelector.svelte'
  import BlockStrip from './BlockStrip.svelte'
  import LaneGrid from './LaneGrid.svelte'
  import BlockInspector from './BlockInspector.svelte'
  import PhrasePresets from './PhrasePresets.svelte'
  import { STEP_PX } from './layout'

  let editMode = $state<EditMode>('ADD')
  let hint = $state('')

  const phrase = $derived($phraseStore.phrase)
  const stepsInBar = $derived($configuratorStore.timeSignature.steps)
  const loopLength = $derived($configuratorStore.loopLength)
  const playing = $derived($transportStore.playing)

  const compiled = $derived(compilePhrase(phrase, stepsInBar, loopLength))
  const slots = $derived(layoutBlocks(phrase, stepsInBar, loopLength))
  const phraseLength = $derived(phrase.sequence.reduce((n, i) => n + (phrase.blocks[i.type]?.length ?? 0), 0))

  // While previewing, the transport plays what the builder shows
  $effect(() => {
    const current = phrase
    if (playing) untrack(() => loadPhrase(current))
  })

  const playhead = $derived(
    playing && $transportStore.currentStep >= 0
      ? ($transportStore.currentBar ?? 0) * stepsInBar + $transportStore.currentStep
      : -1,
  )

  type ResetValue = '1' | '2' | '4' | 'loop'
  const RESET_OPTIONS: { value: ResetValue; label: string }[] = [
    { value: '1', label: 'Every bar' },
    { value: '2', label: 'Every 2 bars' },
    { value: '4', label: 'Every 4 bars' },
    { value: 'loop', label: 'Whole loop' },
  ]
  const resetValue = $derived(String(phrase.resetEvery) as ResetValue)
  function onReset(v: ResetValue) {
    setReset(v === 'loop' ? 'loop' : (Number(v) as Phrase['resetEvery']))
  }

  function savePhrase() {
    const name = prompt('Name this phrase:', phrase.name)
    if (!name) return
    addCustomPhrase({ ...phrase, name })
  }

  // The whole phrase as a file the REAPER drum engine can read
  function exportPhraseFile() {
    const json = JSON.stringify(phraseFile(phrase, stepsInBar, loopLength), null, 1)
    const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }))
    const a = document.createElement('a')
    a.href = url
    a.download = `${phrase.name.replace(/[^a-zA-Z0-9_-]/g, '-').toLowerCase()}.phrase.json`
    a.click()
    URL.revokeObjectURL(url)
  }
</script>

<div class="pb-wrap">
  <!-- Phrase bar -->
  <div class="pb-bar">
    <label class="pb-field">
      <span class="lbl-row">PHRASE</span>
      <input
        class="overlay-input pb-text {$phraseStore.error ? 'bad' : ''}"
        value={$phraseStore.text}
        placeholder="3+3+5+5"
        spellcheck="false"
        aria-label="Phrase short form"
        aria-invalid={!!$phraseStore.error}
        oninput={(e) => setShortForm((e.target as HTMLInputElement).value)}
      />
    </label>
    <SegSelector value={resetValue} options={RESET_OPTIONS} label="RESET" onChange={onReset} />
    <div class="pb-field">
      <span class="lbl-row">SEED</span>
      <div class="pb-seed">
        <span class="pb-seed-value">{phrase.seed}</span>
        <button type="button" class="pb-mini" onclick={rerollSeed} aria-label="Reroll seed" title="Reroll seed">⟳</button>
      </div>
    </div>
    <div class="pb-actions">
      <button type="button" class="btn sm primary" onclick={() => loadPhrase(phrase)}>Use as groove</button>
      <button type="button" class="btn sm" onclick={savePhrase}>Save phrase</button>
      <button type="button" class="btn sm" onclick={exportPhraseFile} title="Save the whole phrase as a file for the REAPER drum engine">Export phrase file</button>
    </div>
  </div>
  <div class="pb-readout {$phraseStore.error ? 'bad' : ''}" role="status">
    {$phraseStore.error ?? readout(phraseLength, stepsInBar, compiled.realignBars)}
  </div>

  <PhrasePresets />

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
    <span class="pb-hint">{hint}</span>
    <span style="margin-left:auto;font-family:var(--font-mono);font-size:9px;color:var(--ash-dead);letter-spacing:0.04em;">shift+click=cycle</span>
  </div>

  <!-- Block strip and lane grid share one horizontal scroll -->
  <div class="pb-scroll">
    <div class="pb-track">
      <BlockStrip
        {phrase}
        {slots}
        {stepsInBar}
        spanSteps={compiled.spanSteps}
        selected={$phraseStore.selected}
        onSelect={selectBlock}
      />
      <LaneGrid {phrase} {compiled} {slots} {stepsInBar} {editMode} {playhead} onHint={(t) => hint = t} />
      {#if playhead >= 0}
        <div class="pb-playhead" style="left:calc(var(--pb-head) + {playhead * STEP_PX}px);"></div>
      {/if}
    </div>
  </div>

  <div class="pb-lane-add">
    <button type="button" class="btn sm" disabled={phrase.lanes.length >= MAX_LANES} onclick={() => addLane('cymbal')}>+ Cymbal lane</button>
    <button type="button" class="btn sm" disabled={phrase.lanes.length >= MAX_LANES} onclick={() => addLane('aux')}>+ Aux lane</button>
  </div>

  <BlockInspector />
</div>
