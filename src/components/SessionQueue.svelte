<script lang="ts">
  import { sessionStore, addToSession, clearSession } from '../lib/stores/session'
  import SessionItemComponent from './SessionItem.svelte'
</script>

<div class="hstack" style="justify-content:space-between;margin-bottom:8px;">
  <span class="lbl-row">{$sessionStore.items.length} ITEM{$sessionStore.items.length === 1 ? '' : 'S'}</span>
  <div class="hstack" style="gap:8px;">
    <button class="btn sm" onclick={() => addToSession()}>+ Add Current</button>
    {#if $sessionStore.items.length > 0}
      <button class="btn sm warn" onclick={clearSession}>Clear All</button>
    {/if}
  </div>
</div>

{#if $sessionStore.items.length === 0}
  <div style="padding:24px 12px;text-align:center;background:#0a0a0a;box-shadow:inset 0 3px 8px rgba(0,0,0,.7);color:var(--color-text-dim);font-family:'VT323',monospace;font-size:15px;letter-spacing:.08em;">
    &gt; QUEUE EMPTY · ADD A PATTERN
  </div>
{:else}
  <div class="vstack" style="gap:2px;max-height:280px;overflow-y:auto;">
    {#each $sessionStore.items as item, i (item.id)}
      <SessionItemComponent {item} index={i} total={$sessionStore.items.length} isActive={i === 0} />
    {/each}
  </div>
{/if}
