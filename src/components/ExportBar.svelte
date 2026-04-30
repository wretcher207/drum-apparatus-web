<script lang="ts">
  import { sessionStore } from '../lib/stores/session'
  import { configuratorStore } from '../lib/stores/configurator'
  import { exportSession } from '../lib/midi-engine'
  import { isRegistered, trialExportsRemaining, consumeTrialExport } from '../lib/license/gate'
  import { transportStore } from '../lib/stores/transport'
  import LED from './chassis/LED.svelte'
  import ScrewHead from './chassis/ScrewHead.svelte'
  import CrtChip from './chassis/CrtChip.svelte'

  let { onUpgradeRequest }: { onUpgradeRequest: () => void } = $props()

  let exporting = $state(false)
  let trialRemainingTick = $state(0)
  let format: 'MIDI' | 'ZIP' = $state('ZIP')

  const remaining = $derived.by(() => {
    trialRemainingTick
    return trialExportsRemaining()
  })

  const itemCount = $derived($sessionStore.items.length)
  const playing = $derived($transportStore.playing)
  const channel = $derived(Object.values($configuratorStore.midiMap.map)[0] ? 10 : 10)

  const statusText = $derived.by(() => {
    if (exporting) return '⧖ EXPORTING · STAND BY'
    if (playing) return '▶ PLAYING · TRANSPORT ENGAGED'
    if (itemCount === 0) return '▶ READY · QUEUE EMPTY'
    return `▶ READY · ${itemCount} PATTERN${itemCount === 1 ? '' : 'S'} QUEUED`
  })

  async function downloadZip() {
    if (itemCount === 0) return
    if (!$isRegistered && remaining <= 0) {
      onUpgradeRequest()
      return
    }
    if (!consumeTrialExport()) {
      onUpgradeRequest()
      return
    }
    trialRemainingTick++
    exporting = true
    try {
      const blob = await exportSession($sessionStore.items)
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = 'drum-apparatus-session.zip'
      a.click()
      URL.revokeObjectURL(url)
    } finally {
      exporting = false
    }
  }
</script>

<div class="bottom-plate">
  <ScrewHead variant={3} position="bl" />
  <ScrewHead variant={4} position="br" />

  <div class="hstack" style="padding-left:30px;gap:22px;">
    <CrtChip value={statusText} bright fontSize={16} />
    <div class="hstack" style="gap:8px;">
      <LED mode={itemCount > 0 ? 'active' : 'off'} size={8} />
      <LED mode={itemCount > 1 ? 'active' : 'off'} size={8} />
      <LED mode={itemCount > 2 ? 'active' : 'off'} size={8} />
      <LED mode={itemCount > 3 ? 'active' : 'off'} size={8} />
      <LED mode={itemCount > 4 ? 'active' : 'off'} size={8} />
      <span class="lbl-row" style="margin-left:4px;">METER</span>
    </div>
  </div>

  <div class="hstack" style="padding-right:30px;gap:18px;flex-wrap:wrap;">
    <span class="lbl-row">FORMAT</span>
    <div class="seg">
      <button class="seg-btn {format === 'MIDI' ? 'active' : ''}" onclick={() => format = 'MIDI'}>MIDI</button>
      <button class="seg-btn {format === 'ZIP' ? 'active' : ''}" onclick={() => format = 'ZIP'}>ZIP</button>
    </div>
    <span class="lbl-row" style="margin-left:10px;">CHANNEL</span>
    <CrtChip value={channel} />

    {#if !$isRegistered}
      <button
        type="button"
        class="btn sm"
        onclick={onUpgradeRequest}
        title="Trial: limited exports per session"
      >
        {remaining > 0 ? `TRIAL · ${remaining} LEFT` : 'TRIAL · BUY'}
      </button>
    {/if}

    <button
      type="button"
      class="btn primary"
      onclick={downloadZip}
      disabled={itemCount === 0 || exporting}
    >
      <LED mode={itemCount > 0 ? 'active' : 'off'} />
      {exporting ? 'EXPORTING…' : `EXPORT ${itemCount} PATTERN${itemCount === 1 ? '' : 'S'}`}
    </button>
  </div>
</div>
