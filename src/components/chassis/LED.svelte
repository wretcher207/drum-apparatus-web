<script lang="ts">
  type Mode = 'off' | 'idle' | 'active' | 'armed' | 'error';
  let { mode = 'idle', size = 12, warn = false }: { mode?: Mode; size?: number; warn?: boolean } = $props();

  // map our app's modes to the design's two states (off / on, with optional warn variant)
  const on = $derived(mode === 'active' || mode === 'armed' || mode === 'idle');
  const sm = $derived(size <= 8);
</script>
<span
  class="led {sm ? 'sm' : ''} {warn || mode === 'error' ? 'warn' : ''} {on ? 'on' : ''}"
  aria-hidden="true"
></span>
