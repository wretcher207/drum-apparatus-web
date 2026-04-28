<script lang="ts">
  import { configuratorStore } from '../lib/stores/configurator';
  import { isRegistered, licenseLast4 } from '../lib/license/gate';
  import { viewModeStore } from '../lib/stores/view';
  import LED from './chassis/LED.svelte';
  import ScrewHead from './chassis/ScrewHead.svelte';
  import CrtChip from './chassis/CrtChip.svelte';

  const config = $derived($configuratorStore);
</script>

<div class="top-plate">
  <ScrewHead variant={1} position="tl" />
  <ScrewHead variant={2} position="tr" />

  <div style="display:flex;align-items:center;gap:18px;padding-left:30px;">
    <div>
      <div class="brand-title">Dead Pixel Drum Apparatus</div>
      <div class="brand-sub">MK II · Drum Pattern Engine</div>
    </div>
  </div>

  <div class="center-logo" aria-label="Dead Pixel Design">
    <img src="/assets/dpd-logo.png" alt="Dead Pixel Design" />
  </div>

  <div style="display:flex;align-items:center;gap:18px;padding-right:30px;">
    <div class="seg" role="radiogroup" aria-label="View mode">
      <button type="button" class="seg-btn {$viewModeStore === 'simple' ? 'active' : ''}" onclick={() => viewModeStore.set('simple')} role="radio" aria-checked={$viewModeStore === 'simple'}>Simple</button>
      <button type="button" class="seg-btn {$viewModeStore === 'studio' ? 'active' : ''}" onclick={() => viewModeStore.set('studio')} role="radio" aria-checked={$viewModeStore === 'studio'}>Studio</button>
    </div>
    <div class="hstack">
      <LED mode="active" />
      <span class="pwr-label">PWR</span>
    </div>
    {#if $isRegistered}
      <CrtChip cap="REG" value="····{$licenseLast4}" />
    {:else}
      <CrtChip cap="FW" value="2.0.0" />
    {/if}
  </div>
</div>
