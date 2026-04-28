<script lang="ts">
  let {
    cap = '',
    value,
    bright = false,
    fontSize = 14,
  }: { cap?: string; value: string | number; bright?: boolean; fontSize?: number } = $props();
</script>
<span class="crt-chip {bright ? 'glow-bright' : 'glow'}" style="font-size:{fontSize}px;">
  {#if cap}<span class="cap">{cap}</span>{/if}{value}
</span>
