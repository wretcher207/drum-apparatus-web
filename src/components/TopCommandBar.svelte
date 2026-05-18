<script lang="ts">
  import { configuratorStore } from '../lib/stores/configurator'
  import { viewModeStore } from '../lib/stores/view'
  import { isRegistered } from '../lib/license/gate'
  import { transportStore } from '../lib/stores/transport'

  let { onUpgradeRequest }: { onUpgradeRequest: () => void } = $props()

  const config = $derived($configuratorStore)
  const playing = $derived($transportStore.playing)
</script>

<header class="cmd-bar">
  <div style="display:flex;align-items:center;gap:14px;">
    <div>
      <div class="cmd-bar-brand">Dead Pixel Drum Apparatus</div>
      <div class="cmd-bar-sub">Premium Groove Engine · MK II</div>
    </div>
    <div class="seg" role="radiogroup" aria-label="View mode">
      <button
        type="button"
        class="seg-btn {$viewModeStore === 'simple' ? 'active' : ''}"
        onclick={() => viewModeStore.set('simple')}
        role="radio"
        aria-checked={$viewModeStore === 'simple'}
      >Simple</button>
      <button
        type="button"
        class="seg-btn {$viewModeStore === 'studio' ? 'active' : ''}"
        onclick={() => viewModeStore.set('studio')}
        role="radio"
        aria-checked={$viewModeStore === 'studio'}
      >Studio</button>
    </div>
  </div>

  <div class="cmd-bar-center">
    <div class="cmd-bar-pattern">{config.pattern.name}</div>
    <div class="cmd-bar-genre">
      {config.pattern.category} · {config.loopLength} {config.loopLength === 1 ? 'BAR' : 'BARS'} · {config.bpm} BPM · {config.timeSignature.name.split(' ')[0]}
    </div>
  </div>

  <div class="cmd-bar-right">
    <div class="status-chip {playing ? 'armed' : ''}">
      <span class="chip-dot"></span>
      {playing ? 'ENGAGED' : 'ARMED'}
    </div>
    <div class="status-chip">
      <span class="chip-dot"></span>
      {config.midiMap.presetName.split(' ').slice(0, 2).join(' ')}
    </div>
    <div class="status-chip {config.dynamics.humanize > 10 ? 'armed' : ''}">
      <span class="chip-dot"></span>
      ERR {config.dynamics.humanize}%
    </div>
    {#if !$isRegistered}
      <button type="button" class="btn sm primary" onclick={onUpgradeRequest}>Upgrade</button>
    {/if}
  </div>
</header>
