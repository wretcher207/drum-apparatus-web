<script lang="ts">
  let {
    value,
    min = 0,
    max = 100,
    step = 1,
    label = '',
    unit = '',
    size = 'md',
    showChip = true,
    onChange,
  }: {
    value: number;
    min?: number;
    max?: number;
    step?: number;
    label?: string;
    unit?: string;
    size?: 'xs' | 'sm' | 'md' | 'lg';
    showChip?: boolean;
    onChange: (v: number) => void;
  } = $props();

  const sizeClass = $derived(size === 'xs' ? 'xs' : size === 'sm' ? 'sm' : '');
  const sizePx = $derived(size === 'lg' ? 52 : size === 'xs' ? 24 : size === 'sm' ? 32 : 46);

  // Pointer rotation: -135deg at min, +135deg at max (270° sweep, top-center)
  const angle = $derived(-135 + ((value - min) / (max - min)) * 270);
  const engaged = $derived(value !== (min + max) / 2);

  function clamp(v: number) { return Math.max(min, Math.min(max, v)); }
  function snap(v: number) { return clamp(Math.round(v / step) * step); }

  let dragging = $state(false);
  let startY = 0;
  let startVal = 0;

  function onPointerDown(e: PointerEvent) {
    dragging = true;
    startY = e.clientY;
    startVal = value;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    e.preventDefault();
  }
  function onPointerMove(e: PointerEvent) {
    if (!dragging) return;
    const dy = startY - e.clientY;
    const range = max - min;
    const sens = e.shiftKey ? range / 600 : range / 180;
    const next = snap(startVal + dy * sens);
    if (next !== value) onChange(next);
  }
  function onPointerUp(e: PointerEvent) {
    dragging = false;
    (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
  }
  function onKey(e: KeyboardEvent) {
    let next = value;
    const big = step * 10;
    if (e.key === 'ArrowUp' || e.key === 'ArrowRight') next = clamp(value + step);
    else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') next = clamp(value - step);
    else if (e.key === 'PageUp') next = clamp(value + big);
    else if (e.key === 'PageDown') next = clamp(value - big);
    else if (e.key === 'Home') next = min;
    else if (e.key === 'End') next = max;
    else return;
    e.preventDefault();
    if (next !== value) onChange(next);
  }
  function onWheel(e: WheelEvent) {
    e.preventDefault();
    const dir = e.deltaY < 0 ? 1 : -1;
    const big = e.shiftKey ? step * 10 : step;
    const next = clamp(value + dir * big);
    if (next !== value) onChange(next);
  }
</script>

<div class="knob-group">
  <div
    class="knob {sizeClass} {engaged ? 'engaged' : ''}"
    role="slider"
    tabindex="0"
    aria-label={label}
    aria-valuemin={min}
    aria-valuemax={max}
    aria-valuenow={value}
    style="width:{sizePx}px;height:{sizePx}px;"
    onpointerdown={onPointerDown}
    onpointermove={onPointerMove}
    onpointerup={onPointerUp}
    onpointercancel={onPointerUp}
    onkeydown={onKey}
    onwheel={onWheel}
  >
    <div class="pointer" style="--a:{angle}deg"></div>
  </div>
  {#if label}<div class="knob-label">{label}</div>{/if}
  {#if showChip}
    <span class="crt-chip {engaged ? 'glow-bright' : 'glow'}">{value}{unit}</span>
  {/if}
</div>
