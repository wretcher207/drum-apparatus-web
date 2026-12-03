<script lang="ts">
  import { configuratorStore } from '../../lib/stores/configurator'
  import { exportRhythmTemplate } from '../../lib/midi-engine'
  import { consumeTrialExport } from '../../lib/license/gate'
  import { laneLabel } from './layout'

  let { onUpgradeRequest, onExported }: { onUpgradeRequest: () => void; onExported: () => void } = $props()

  // One lane of the current phrase as single-pitch notes, for bass, guitar or synth tracks
  const phrase = $derived($configuratorStore.pattern.phrase)
  let lane = $state('kick')
  let pitch = $state(60)
  let gate: '16th' | 'next' = $state('16th')
  const laneId = $derived(phrase?.lanes.some(l => l.id === lane) ? lane : phrase?.lanes[0]?.id ?? '')

  function download() {
    if (!phrase || !laneId) return
    if (!consumeTrialExport()) { onUpgradeRequest(); return }
    onExported()
    const bytes = exportRhythmTemplate(phrase, laneId, {
      stepsInBar: $configuratorStore.timeSignature.steps,
      loopLength: $configuratorStore.loopLength,
      bpm: $configuratorStore.bpm,
      pitch,
      gate,
    })
    const url = URL.createObjectURL(new Blob([bytes], { type: 'audio/midi' }))
    const a = document.createElement('a')
    a.href = url
    a.download = `${phrase.name.replace(/[^a-zA-Z0-9_-]/g, '-').toLowerCase()}-rhythm.mid`
    a.click()
    URL.revokeObjectURL(url)
  }
</script>

{#if phrase}
  <div class="tb-section">
    <div class="tb-section-label">Rhythm Template</div>
    <div class="pb-rhythm">
      <select class="pb-select" value={laneId} aria-label="Lane to export"
        onchange={(e) => lane = (e.target as HTMLSelectElement).value}>
        {#each phrase.lanes as l}
          <option value={l.id}>{laneLabel(phrase, l.id)}</option>
        {/each}
      </select>
      <span class="lbl-row">NOTE</span>
      <input class="pb-num" type="number" min="0" max="127" value={pitch} aria-label="Note number"
        onchange={(e) => pitch = Math.max(0, Math.min(127, Math.round(Number((e.target as HTMLInputElement).value) || 0)))} />
    </div>
    <div class="pb-rhythm">
      <div class="seg" role="group" aria-label="Note length">
        <button type="button" class="seg-btn {gate === '16th' ? 'active' : ''}" onclick={() => gate = '16th'}>16th</button>
        <button type="button" class="seg-btn {gate === 'next' ? 'active' : ''}" onclick={() => gate = 'next'}>To next hit</button>
      </div>
      <button type="button" class="btn sm" onclick={download}>Export rhythm</button>
    </div>
    <div class="pb-note">One note per hit of this lane, on channel 1. Drop it on a bass, guitar or synth track.</div>
  </div>
{/if}
