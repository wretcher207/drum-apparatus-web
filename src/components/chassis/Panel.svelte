<script lang="ts">
  import ScrewHead from './ScrewHead.svelte';
  import LED from './LED.svelte';
  import type { Snippet } from 'svelte';

  type LedMode = 'off' | 'idle' | 'active' | 'armed' | 'error';

  let {
    title,
    subtitle = '',
    led = 'idle' as LedMode,
    statusLabel = '',
    headerRight,
    children,
    screwVariants = [1, 2, 3, 4] as [1|2|3|4, 1|2|3|4, 1|2|3|4, 1|2|3|4],
  }: {
    title: string;
    subtitle?: string;
    led?: LedMode;
    statusLabel?: string;
    headerRight?: Snippet;
    children?: Snippet;
    screwVariants?: [1|2|3|4, 1|2|3|4, 1|2|3|4, 1|2|3|4];
  } = $props();
</script>

<div class="panel">
  <ScrewHead variant={screwVariants[0]} position="tl" />
  <ScrewHead variant={screwVariants[1]} position="tr" />
  <ScrewHead variant={screwVariants[2]} position="bl" />
  <ScrewHead variant={screwVariants[3]} position="br" />

  <div class="panel-header">
    <div class="panel-title">
      {title}
      {#if subtitle}<span class="thin">· {subtitle}</span>{/if}
    </div>
    <div class="hstack">
      {#if headerRight}{@render headerRight()}{/if}
      {#if statusLabel}
        <LED mode={led} size={8} />
        <span class="lbl-row">{statusLabel}</span>
      {/if}
    </div>
  </div>

  {#if children}{@render children()}{/if}
</div>
