<script lang="ts">
  import { onDestroy } from 'svelte'
  import { GROOVE_LIBRARY } from '../lib/constants/grooves'
  import { getAnchors } from '../lib/orb/interpolate'
  import { loadOrbBlend } from '../lib/stores/configurator'
  import type { OrbCoord, AnchorPreset, AnchorResult } from '../lib/orb/interpolate'

  const SNAP_RADIUS = 0.08

  let svgEl: SVGSVGElement | null = $state(null)
  let orbPos: OrbCoord = $state({ x: 0.42, y: 0.48 })
  let dragging = $state(false)
  let activeAnchor = $state<AnchorPreset | null>(null)
  let hoveredAnchor = $state<AnchorPreset | null>(null)
  let lastResult = $state<AnchorResult | null>(null)

  const anchors = getAnchors(GROOVE_LIBRARY)

  // Throttle drag updates to ~30Hz
  let throttleTimer: ReturnType<typeof setTimeout> | null = null

  function svgCoordFromEvent(e: MouseEvent | TouchEvent): OrbCoord | null {
    if (!svgEl) return null
    const rect = svgEl.getBoundingClientRect()
    let clientX: number, clientY: number
    if (e instanceof TouchEvent) {
      if (e.touches.length === 0) return null
      clientX = e.touches[0].clientX
      clientY = e.touches[0].clientY
    } else {
      clientX = e.clientX
      clientY = e.clientY
    }
    const x = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width))
    // Flip Y: top of pad = high intensity (y_coord=1), bottom = laid-back (y_coord=0)
    const y = Math.max(0, Math.min(1, 1 - (clientY - rect.top) / rect.height))
    return { x, y }
  }

  function snapToAnchor(coord: OrbCoord): OrbCoord {
    for (const a of anchors) {
      const dx = coord.x - a.orbCoord.x
      const dy = coord.y - a.orbCoord.y
      if (Math.sqrt(dx * dx + dy * dy) <= SNAP_RADIUS) {
        return { x: a.orbCoord.x, y: a.orbCoord.y }
      }
    }
    return coord
  }

  function applyOrbPosition(raw: OrbCoord) {
    const snapped = snapToAnchor(raw)
    orbPos = snapped
    const result = loadOrbBlend(snapped)
    lastResult = result
    activeAnchor = result.snapped ? result.anchorA : null
  }

  function onPointerDown(e: MouseEvent | TouchEvent) {
    e.preventDefault()
    dragging = true
    const coord = svgCoordFromEvent(e)
    if (coord) applyOrbPosition(coord)
  }

  function onPointerMove(e: MouseEvent | TouchEvent) {
    if (!dragging) return
    e.preventDefault()
    if (throttleTimer) return
    throttleTimer = setTimeout(() => { throttleTimer = null }, 33)
    const coord = svgCoordFromEvent(e)
    if (coord) applyOrbPosition(coord)
  }

  function onPointerUp() {
    dragging = false
  }

  function onAnchorClick(a: AnchorPreset) {
    orbPos = { x: a.orbCoord.x, y: a.orbCoord.y }
    const result = loadOrbBlend(orbPos)
    lastResult = result
    activeAnchor = a
  }

  $effect(() => {
    window.addEventListener('mousemove', onPointerMove as EventListener)
    window.addEventListener('mouseup', onPointerUp)
    window.addEventListener('touchmove', onPointerMove as EventListener, { passive: false })
    window.addEventListener('touchend', onPointerUp)
    return () => {
      window.removeEventListener('mousemove', onPointerMove as EventListener)
      window.removeEventListener('mouseup', onPointerUp)
      window.removeEventListener('touchmove', onPointerMove as EventListener)
      window.removeEventListener('touchend', onPointerUp)
    }
  })

  onDestroy(() => {
    if (throttleTimer) clearTimeout(throttleTimer)
  })

  // Label for blend status
  const statusLabel = $derived.by(() => {
    if (!lastResult) return 'Drag the orb to morph the groove'
    if (lastResult.snapped || !lastResult.anchorB) return lastResult.anchorA.name
    const pctA = Math.round(lastResult.w1 * 100)
    const pctB = 100 - pctA
    return `${pctA}% ${lastResult.anchorA.name} / ${pctB}% ${lastResult.anchorB.name}`
  })
</script>

<div class="orb-pad-wrapper select-none">
  <!-- Axis labels -->
  <div class="axis-label-top">
    <span class="axis-dim">WEIGHT →</span>
    <span class="axis-range-left">AIRY</span>
    <span class="axis-range-right">BLAST</span>
  </div>

  <div class="pad-row">
    <!-- Y-axis label -->
    <div class="axis-label-side">
      <span class="axis-dim rotated">INTENSITY</span>
      <span class="axis-y-top">AGG</span>
      <span class="axis-y-bot">LAID-BACK</span>
    </div>

    <!-- SVG pad -->
    <!-- svelte-ignore a11y_no_static_element_interactions -->
    <svg
      bind:this={svgEl}
      class="orb-svg"
      viewBox="0 0 100 100"
      preserveAspectRatio="xMidYMid meet"
      onmousedown={onPointerDown}
      ontouchstart={onPointerDown}
      role="none"
    >
      <!-- Background grid lines -->
      <line x1="33" y1="0" x2="33" y2="100" class="grid-line" />
      <line x1="66" y1="0" x2="66" y2="100" class="grid-line" />
      <line x1="0" y1="33" x2="100" y2="33" class="grid-line" />
      <line x1="0" y1="66" x2="100" y2="66" class="grid-line" />

      <!-- Zone labels (subtle) -->
      <text x="4" y="97" class="zone-label">DOOM</text>
      <text x="4" y="4" class="zone-label" dominant-baseline="hanging">BREAKDOWN</text>
      <text x="68" y="97" class="zone-label">D-BEAT</text>
      <text x="68" y="4" class="zone-label" dominant-baseline="hanging">BLAST</text>

      <!-- Anchor dots -->
      {#each anchors as anchor}
        {@const ax = anchor.orbCoord.x * 100}
        {@const ay = (1 - anchor.orbCoord.y) * 100}
        {@const isActive = activeAnchor?.name === anchor.name}
        {@const isHovered = hoveredAnchor?.name === anchor.name}
        <!-- svelte-ignore a11y_no_static_element_interactions -->
        <g
          class="anchor-group"
          onmouseenter={() => { hoveredAnchor = anchor }}
          onmouseleave={() => { hoveredAnchor = null }}
          onclick={() => onAnchorClick(anchor)}
          role="none"
        >
          <!-- Snap zone ring (subtle) -->
          <circle
            cx={ax} cy={ay}
            r={SNAP_RADIUS * 100}
            class="snap-ring"
          />
          <!-- Dot -->
          <circle
            cx={ax} cy={ay}
            r={isActive ? 2.8 : isHovered ? 2.4 : 1.8}
            class="anchor-dot {isActive ? 'anchor-active' : ''}"
          />
          <!-- Label on hover -->
          {#if isHovered || isActive}
            {@const labelX = ax < 50 ? ax + 3.5 : ax - 3.5}
            {@const anchor_attr = ax < 50 ? 'start' : 'end'}
            <text
              x={labelX} y={ay - 3}
              text-anchor={anchor_attr}
              class="anchor-label"
            >{anchor.name}</text>
          {/if}
        </g>
      {/each}

      <!-- Orb glow -->
      <circle
        cx={orbPos.x * 100}
        cy={(1 - orbPos.y) * 100}
        r="7"
        class="orb-glow"
      />
      <!-- Orb -->
      <circle
        cx={orbPos.x * 100}
        cy={(1 - orbPos.y) * 100}
        r="4"
        class="orb {dragging ? 'orb-dragging' : ''}"
      />
      <!-- Orb crosshair lines -->
      <line
        x1={orbPos.x * 100} y1="0"
        x2={orbPos.x * 100} y2="100"
        class="crosshair"
      />
      <line
        x1="0" y1={(1 - orbPos.y) * 100}
        x2="100" y2={(1 - orbPos.y) * 100}
        class="crosshair"
      />
    </svg>
  </div>

  <!-- Status bar -->
  <div class="status-bar">
    <span class="status-label">{statusLabel}</span>
  </div>
</div>

<style>
  .orb-pad-wrapper {
    display: flex;
    flex-direction: column;
    gap: 4px;
    width: 100%;
  }

  .axis-label-top {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 0 24px 0 32px;
    font-family: 'Space Grotesk', sans-serif;
    font-size: 9px;
    font-weight: 700;
    letter-spacing: 0.08em;
    color: var(--color-dp-text-muted);
  }

  .axis-range-left { margin-left: auto; }
  .axis-range-right { margin-left: auto; }

  .axis-dim {
    text-transform: uppercase;
    opacity: 0.5;
  }

  .pad-row {
    display: flex;
    align-items: stretch;
    gap: 4px;
  }

  .axis-label-side {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: space-between;
    width: 24px;
    font-family: 'Space Grotesk', sans-serif;
    font-size: 9px;
    font-weight: 700;
    letter-spacing: 0.06em;
    color: var(--color-dp-text-muted);
    padding: 4px 0;
  }

  .rotated {
    writing-mode: vertical-rl;
    text-orientation: mixed;
    transform: rotate(180deg);
    opacity: 0.5;
    text-transform: uppercase;
    font-size: 8px;
  }

  .axis-y-top, .axis-y-bot {
    writing-mode: vertical-rl;
    text-orientation: mixed;
    font-size: 8px;
    transform: rotate(180deg);
  }

  .orb-svg {
    flex: 1;
    aspect-ratio: 1;
    cursor: crosshair;
    background: var(--color-dp-sunken, #0d0d0d);
    border: 1px solid rgba(255, 255, 255, 0.06);
    box-shadow: inset 0 2px 6px rgba(0, 0, 0, 0.4);
    display: block;
    width: 100%;
    touch-action: none;
  }

  .grid-line {
    stroke: rgba(255, 255, 255, 0.04);
    stroke-width: 0.5;
  }

  .zone-label {
    font-family: 'Space Grotesk', sans-serif;
    font-size: 3.5px;
    fill: rgba(255, 255, 255, 0.12);
    font-weight: 700;
    letter-spacing: 0.06em;
    pointer-events: none;
  }

  .snap-ring {
    fill: none;
    stroke: rgba(0, 162, 253, 0.06);
    stroke-width: 0.5;
    stroke-dasharray: 1 1;
  }

  .anchor-group {
    cursor: pointer;
  }

  .anchor-dot {
    fill: #00a2fd;
    opacity: 0.6;
    transition: r 0.1s ease, opacity 0.1s ease;
  }

  .anchor-dot.anchor-active {
    fill: #00a2fd;
    opacity: 1;
  }

  .anchor-group:hover .anchor-dot {
    opacity: 1;
  }

  .anchor-label {
    font-family: 'Space Grotesk', sans-serif;
    font-size: 3.2px;
    fill: #00a2fd;
    font-weight: 600;
    pointer-events: none;
    letter-spacing: 0.04em;
  }

  .orb-glow {
    fill: rgba(255, 107, 0, 0.15);
    pointer-events: none;
  }

  .orb {
    fill: #ff6b00;
    stroke: rgba(255, 180, 80, 0.6);
    stroke-width: 0.8;
    cursor: grab;
    filter: drop-shadow(0 0 2px rgba(255, 107, 0, 0.8));
    transition: r 0.08s ease;
  }

  .orb.orb-dragging {
    cursor: grabbing;
    r: 4.5;
    filter: drop-shadow(0 0 4px rgba(255, 107, 0, 0.9));
  }

  .crosshair {
    stroke: rgba(255, 107, 0, 0.18);
    stroke-width: 0.4;
    stroke-dasharray: 2 2;
    pointer-events: none;
  }

  .status-bar {
    padding: 4px 8px;
    background: var(--color-dp-surface, #1a1a1a);
    border: 1px solid rgba(255, 255, 255, 0.04);
  }

  .status-label {
    font-family: 'Space Grotesk', sans-serif;
    font-size: 10px;
    font-weight: 600;
    color: #ff6b00;
    letter-spacing: 0.04em;
    text-transform: uppercase;
    opacity: 0.85;
  }
</style>
