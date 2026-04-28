<script lang="ts">
  import LED from './LED.svelte';
  import type { Snippet } from 'svelte';

  type LedMode = 'off' | 'idle' | 'active' | 'armed' | 'error';

  let {
    label = '',
    moduleId = '',
    sunken = false,
    led = 'idle' as LedMode,
    headerRight,
    children,
    paddingClass = 'p-4',
  }: {
    label?: string;
    moduleId?: string;
    sunken?: boolean;
    led?: LedMode;
    headerRight?: Snippet;
    children?: Snippet;
    paddingClass?: string;
  } = $props();
</script>

<section class="dp-bezel {sunken ? 'dp-bezel--sunken' : ''} flex flex-col">
  {#if label}
    <header class="dp-bezel-header">
      <LED mode={led} />
      {#if moduleId}
        <span class="dp-plate">{moduleId}</span>
      {/if}
      <span class="dp-engraved-strong text-[11px] flex-1">{label}</span>
      {#if headerRight}
        <div class="flex items-center gap-2">{@render headerRight()}</div>
      {/if}
    </header>
  {/if}
  <div class="{paddingClass} flex-1 min-h-0">
    {#if children}{@render children()}{/if}
  </div>
</section>
