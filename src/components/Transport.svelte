<script lang="ts">
  import { transportStore } from '../lib/stores/transport'
  import { configuratorStore } from '../lib/stores/configurator'
  import { startTransport, stopTransport } from '../lib/audio/scheduler'
  import { setMasterVolume } from '../lib/audio/engine'
  import LED from './chassis/LED.svelte'

  const playing = $derived($transportStore.playing)
  const masterVol = $derived($transportStore.masterVolume)

  $effect(() => { setMasterVolume(masterVol) })

  function togglePlay() { if (playing) stopTransport(); else startTransport() }

  let taps: number[] = []
  function tapTempo() {
    const now = performance.now()
    taps.push(now)
    taps = taps.filter(t => now - t < 2000).slice(-4)
    if (taps.length >= 2) {
      const intervals: number[] = []
      for (let i = 1; i < taps.length; i++) intervals.push(taps[i] - taps[i - 1])
      const avg = intervals.reduce((a, b) => a + b, 0) / intervals.length
      const bpm = Math.round(60000 / avg)
      configuratorStore.update(s => ({ ...s, bpm: Math.max(60, Math.min(300, bpm)) }))
    }
  }
</script>

<div class="hstack" style="gap:8px;">
  <LED mode={playing ? 'active' : 'idle'} size={8} />
  <button type="button" class="btn sm {playing ? 'warn' : ''}" onclick={togglePlay}>
    {playing ? '■ STOP' : '▶ PLAY'}
  </button>
  <button type="button" class="btn sm" onclick={tapTempo}>TAP</button>
</div>
