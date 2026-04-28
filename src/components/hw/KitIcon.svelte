<script lang="ts">
  import type { KitPiece } from '../../lib/types';

  let { piece, size = 14 }: { piece: KitPiece; size?: number } = $props();

  function group(p: KitPiece): 'kick' | 'snare' | 'tom' | 'hat' | 'ride' | 'crash' | 'effect' {
    if (p.startsWith('KICK')) return 'kick';
    if (p.startsWith('SNARE')) return 'snare';
    if (p.startsWith('TOM')) return 'tom';
    if (p.startsWith('HH')) return 'hat';
    if (p.startsWith('RIDE')) return 'ride';
    if (p.startsWith('CRASH') || p === 'BIG_CRASH') return 'crash';
    return 'effect';
  }

  const g = $derived(group(piece));
</script>

<svg width={size} height={size} viewBox="0 0 16 16" aria-hidden="true" class="flex-shrink-0">
  {#if g === 'kick'}
    <!-- filled square = kick drum -->
    <rect x="3" y="3" width="10" height="10" fill="currentColor" />
  {:else if g === 'snare'}
    <!-- two horizontal bars = snare wires -->
    <rect x="2" y="4" width="12" height="2" fill="currentColor" />
    <rect x="2" y="10" width="12" height="2" fill="currentColor" />
  {:else if g === 'tom'}
    <!-- diamond = tom -->
    <polygon points="8,2 14,8 8,14 2,8" fill="none" stroke="currentColor" stroke-width="1.5" />
  {:else if g === 'hat'}
    <!-- two opposing triangles = hi-hat cymbals -->
    <polygon points="2,5 14,5 8,9" fill="currentColor" />
    <polygon points="2,11 14,11 8,7" fill="currentColor" opacity="0.6" />
  {:else if g === 'ride'}
    <!-- circle with center dot = ride -->
    <circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" stroke-width="1.5" />
    <circle cx="8" cy="8" r="1.6" fill="currentColor" />
  {:else if g === 'crash'}
    <!-- starburst = crash -->
    <line x1="8" y1="1" x2="8" y2="15" stroke="currentColor" stroke-width="1.4" />
    <line x1="1" y1="8" x2="15" y2="8" stroke="currentColor" stroke-width="1.4" />
    <line x1="3" y1="3" x2="13" y2="13" stroke="currentColor" stroke-width="1.4" />
    <line x1="13" y1="3" x2="3" y2="13" stroke="currentColor" stroke-width="1.4" />
  {:else}
    <!-- effect: small filled triangle -->
    <polygon points="8,3 14,13 2,13" fill="currentColor" />
  {/if}
</svg>
