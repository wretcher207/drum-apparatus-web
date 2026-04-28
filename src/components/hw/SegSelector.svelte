<script lang="ts" generics="T extends string | number">
  type Option = { value: T; label: string };
  let {
    value,
    options,
    label = '',
    onChange,
  }: { value: T; options: Option[]; label?: string; onChange: (v: T) => void } = $props();
</script>

<div class="vstack" style="gap:6px;min-width:0;align-items:flex-start;">
  {#if label}<span class="lbl-row">{label}</span>{/if}
  <div class="seg" role="radiogroup" aria-label={label}>
    {#each options as opt}
      <button
        type="button"
        class="seg-btn {opt.value === value ? 'active' : ''}"
        role="radio"
        aria-checked={opt.value === value}
        onclick={() => onChange(opt.value)}
      >{opt.label}</button>
    {/each}
  </div>
</div>
