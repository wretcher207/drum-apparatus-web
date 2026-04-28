<script lang="ts">
  let {
    checked,
    label = '',
    onChange,
  }: { checked: boolean; label?: string; onChange: (v: boolean) => void } = $props();
</script>

<div class="hstack" style="gap:8px;">
  {#if label}<span class="lbl-row">{label}</span>{/if}
  <div class="seg" role="switch" aria-checked={checked} aria-label={label}>
    <button type="button" class="seg-btn {checked ? 'active' : ''}" onclick={() => onChange(true)}>ON</button>
    <button type="button" class="seg-btn {!checked ? 'active' : ''}" onclick={() => onChange(false)}>OFF</button>
  </div>
</div>
