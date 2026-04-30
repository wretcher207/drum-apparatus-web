<script lang="ts">
  let {
    value,
    width = 3,
    color = 'orange',
    pad = '0',
  }: {
    value: string | number;
    width?: number;
    color?: 'orange' | 'blue' | 'dim';
    pad?: string;
  } = $props();

  const display = $derived(String(value).padStart(width, pad));
  const colorClass = $derived(
    color === 'blue' ? 'dp-seg--blue' : color === 'dim' ? 'dp-seg--dim' : ''
  );
</script>

<span class="dp-seg {colorClass}">{display}</span>
