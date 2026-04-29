<script lang="ts">
  import { onDestroy } from 'svelte'
  import { configuratorStore } from '../lib/stores/configurator'
  import type { Writable } from 'svelte/store'

  type AudioApi = typeof import('../lib/audio-engine')
  type TransportState = { playing: boolean; ready: boolean; loading: boolean }

  let audio: AudioApi | null = $state(null)
  let transportState = $state<TransportState>({ playing: false, ready: false, loading: false })
  let unsub: (() => void) | null = null

  async function ensureLoaded(): Promise<AudioApi> {
    if (audio) return audio
    transportState = { ...transportState, loading: true }
    const mod = await import('../lib/audio-engine')
    audio = mod
    unsub = (mod.transportStore as Writable<TransportState>).subscribe(s => {
      transportState = s
    })
    return mod
  }

  async function togglePlay() {
    const a = await ensureLoaded()
    if (transportState.playing) {
      a.stop()
    } else {
      await a.play()
    }
  }

  onDestroy(() => {
    unsub?.()
    audio?.teardown()
  })
</script>

<div class="flex items-center gap-3 px-4 py-2 bg-[var(--color-dp-surface)]">
  <button
    onclick={togglePlay}
    disabled={transportState.loading}
    class="flex items-center justify-center w-10 h-10 bg-[var(--color-dp-primary,#FF6B00)] text-black hover:opacity-90 active:translate-y-px disabled:opacity-50 transition-opacity duration-200"
    aria-label={transportState.playing ? 'Stop' : 'Play'}
  >
    {#if transportState.loading}
      <span class="text-xs">…</span>
    {:else if transportState.playing}
      <svg viewBox="0 0 12 12" class="w-3 h-3 fill-current"><rect x="0" y="0" width="12" height="12" /></svg>
    {:else}
      <svg viewBox="0 0 12 12" class="w-3 h-3 fill-current"><polygon points="2,1 11,6 2,11" /></svg>
    {/if}
  </button>

  <div class="flex flex-col text-xs">
    <span class="text-[var(--color-dp-text-muted)] uppercase tracking-[-0.02em] font-bold font-['Space_Grotesk']">Now Playing</span>
    <span class="text-[var(--color-dp-text)]">
      {$configuratorStore.pattern.name}
      <span class="text-[var(--color-dp-text-dim)]">· {$configuratorStore.bpm} BPM · {$configuratorStore.timeSignature.name}</span>
    </span>
  </div>

  <div class="flex-1"></div>

  {#if transportState.playing}
    <span class="text-[10px] text-[var(--color-dp-secondary,#00A2FD)] uppercase tracking-[-0.02em] font-bold font-['Space_Grotesk']">● Live</span>
  {/if}
</div>
