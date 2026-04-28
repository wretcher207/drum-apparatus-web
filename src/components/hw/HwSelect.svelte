<script lang="ts">
  type Option = { value: string; label: string };
  let {
    value,
    options,
    label = '',
    onChange,
    minWidth = '120px',
  }: { value: string; options: Option[]; label?: string; onChange: (v: string) => void; minWidth?: string } = $props();
</script>

<div class="vstack" style="gap:6px;min-width:0;align-items:flex-start;flex:1;">
  {#if label}<span class="lbl-row">{label}</span>{/if}
  <div class="crt-select" style="min-width:{minWidth};width:100%;">
    <select {value} onchange={(e) => onChange((e.target as HTMLSelectElement).value)}>
      {#each options as opt}
        <option value={opt.value}>{opt.label}</option>
      {/each}
    </select>
    <span class="arrow">▼</span>
  </div>
</div>
