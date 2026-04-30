<script lang="ts">
  import { libraryStore } from '../lib/stores/library'
  import { configuratorStore, loadGroove } from '../lib/stores/configurator'
  import { sessionStore, addToSession, clearSession } from '../lib/stores/session'
  import { transportStore } from '../lib/stores/transport'
  import { startTransport, stopTransport } from '../lib/audio/scheduler'
  import { setMasterVolume } from '../lib/audio/engine'
  import { isRegistered, trialExportsRemaining, consumeTrialExport } from '../lib/license/gate'
  import { exportSession, exportSingle } from '../lib/midi-engine'
  import type { Groove } from '../lib/types'
  import LED from './chassis/LED.svelte'
  import Knob from './hw/Knob.svelte'
  import CrtChip from './chassis/CrtChip.svelte'

  let { onUpgradeRequest }: { onUpgradeRequest: () => void } = $props()

  // Vibe = curated label + groove pointer (by name + category match, with fallback)
  type Vibe = { id: string; label: string; mood: string; bpm: number; matchName?: string; matchCategory?: string }

  const VIBES: Vibe[] = [
    { id: 'sunday',   label: 'Sunday Morning',  mood: 'Easy half-time, ride and brushes', bpm:  82 },
    { id: 'verse',    label: 'Verse Pulse',     mood: 'Steady 8ths, cross-stick snare',   bpm:  98 },
    { id: 'anthem',   label: 'Anthem Build',    mood: 'Driving 8ths, big snare on 2 & 4', bpm: 124 },
    { id: 'indie',    label: 'Indie Strummer',  mood: 'Loose, slightly behind the beat',  bpm: 112 },
    { id: 'halftime', label: 'Half-Time Chorus',mood: 'Fat snare on 3, kick simple',      bpm:  86 },
    { id: 'driving',  label: 'Driving Rock',    mood: 'Quarter kick, snare on 2 & 4',     bpm: 132 },
    { id: 'ballad',   label: 'Slow Ballad',     mood: '6/8 feel, soft dynamics',          bpm:  72 },
    { id: 'pop',      label: 'Pop Pulse',       mood: '16th hats, tight pocket',          bpm: 116 },
    { id: 'tomroll',  label: 'Tom Build',       mood: 'Toms walking down the kit',        bpm: 100 },
    { id: 'shuffle',  label: 'Loose Shuffle',   mood: 'Triplet feel, ghost notes',        bpm:  94 },
    { id: 'big',      label: 'Big Stadium',     mood: 'Wide reverb feel, crash on 1',     bpm: 128 },
    { id: 'lofi',     label: 'Lo-Fi Chill',     mood: 'Behind the beat, soft kick',       bpm:  78 },
  ]

  // Pick a groove for each vibe from whatever's available
  const allGrooves = $derived<Groove[]>([
    ...$libraryStore.presets.flatMap(c => c.grooves),
    ...$libraryStore.custom,
  ])

  function pickGroove(v: Vibe, idx: number): Groove | undefined {
    if (allGrooves.length === 0) return undefined
    return allGrooves[idx % allGrooves.length]
  }

  let selectedVibeId = $state(VIBES[0].id)

  function selectVibe(v: Vibe, idx: number) {
    const g = pickGroove(v, idx)
    if (!g) return
    selectedVibeId = v.id
    loadGroove(g.kickNotation ?? '', g.snareNotation ?? '', v.label, v.mood)
    configuratorStore.update(s => ({ ...s, bpm: v.bpm }))
  }

  // transport
  const playing = $derived($transportStore.playing)
  const masterVol = $derived($transportStore.masterVolume)
  $effect(() => { setMasterVolume(masterVol) })
  function togglePlay() { if (playing) stopTransport(); else startTransport() }

  // exports
  let exporting = $state(false)
  let trialTick = $state(0)
  const remaining = $derived.by(() => { trialTick; return trialExportsRemaining() })

  async function exportNow() {
    if (!$isRegistered && remaining <= 0) { onUpgradeRequest(); return }
    if (!consumeTrialExport()) { onUpgradeRequest(); return }
    trialTick++
    exporting = true
    try {
      // If session has items, export zip; otherwise export the current pattern as a single MIDI
      if ($sessionStore.items.length > 0) {
        const blob = await exportSession($sessionStore.items)
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url; a.download = 'drum-apparatus-session.zip'; a.click()
        URL.revokeObjectURL(url)
      } else {
        addToSession()
        const item = $sessionStore.items[$sessionStore.items.length - 1]
        const blob = exportSingle(item)
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url; a.download = `${$configuratorStore.pattern.name.replace(/[^a-z0-9-_]/gi, '-').toLowerCase()}.mid`; a.click()
        URL.revokeObjectURL(url)
      }
    } finally { exporting = false }
  }
</script>

<!-- HERO STRIP -->
<div style="padding:48px 32px 28px;text-align:center;">
  <div style="font-family:'Barlow Condensed',sans-serif;font-size:11px;letter-spacing:.32em;color:var(--color-text-muted);text-transform:uppercase;margin-bottom:10px;">
    DRUM PROGRAMMING FOR PEOPLE WHO DON'T PLAY DRUMS
  </div>
  <h1 style="font-family:'Barlow Condensed',sans-serif;font-weight:700;font-size:42px;letter-spacing:.04em;color:var(--color-text-primary);text-transform:uppercase;line-height:1;text-shadow:0 -1px 0 rgba(0,0,0,.9), 0 1px 0 rgba(255,245,220,.08);">
    What's the song?
  </h1>
  <p style="margin-top:10px;color:var(--color-text-muted);font-size:14px;font-family:'Inter',sans-serif;">
    Pick a vibe. Set the tempo. Hit play. Drag the MIDI into your DAW.
  </p>
</div>

<!-- VIBE GRID -->
<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:14px;padding:0 32px 28px;">
  {#each VIBES as v, i}
    {@const active = selectedVibeId === v.id}
    <button
      type="button"
      onclick={() => selectVibe(v, i)}
      style="
        position:relative;text-align:left;padding:18px 16px;cursor:pointer;border:0;
        background:
          radial-gradient(ellipse at 20% 10%, rgba(255,245,220,.06) 0%, transparent 55%),
          linear-gradient(168deg,#2a2b27 0%,#1c1d18 70%,#13140e 100%);
        box-shadow:
          inset 0 1px 0 rgba(255,245,220,.14),
          inset 0 -1px 0 rgba(0,0,0,.85),
          inset -1px 0 0 rgba(0,0,0,.5),
          0 2px 4px rgba(0,0,0,.6),
          0 6px 14px rgba(0,0,0,.35),
          0 0 0 1px {active ? 'rgba(255,195,57,.55)' : 'rgba(0,0,0,.85)'};
        transition: transform 120ms cubic-bezier(.175,.885,.32,1.275), box-shadow 160ms;
      "
      onmouseenter={(e) => (e.currentTarget as HTMLElement).style.transform = 'translateY(-1px)'}
      onmouseleave={(e) => (e.currentTarget as HTMLElement).style.transform = ''}
    >
      <div class="hstack" style="justify-content:space-between;margin-bottom:10px;">
        <LED mode={active ? 'active' : 'off'} size={8} />
        <span class="lbl-row">{String(i + 1).padStart(2, '0')} · {v.bpm} BPM</span>
      </div>
      <div style="font-family:'Barlow Condensed',sans-serif;font-weight:700;font-size:18px;letter-spacing:.06em;color:var(--color-text-primary);text-transform:uppercase;line-height:1.1;">
        {v.label}
      </div>
      <div style="margin-top:6px;font-family:'Inter',sans-serif;font-size:12px;color:var(--color-text-muted);line-height:1.4;">
        {v.mood}
      </div>
    </button>
  {/each}
</div>

<!-- BIG CONTROL STRIP -->
<div style="margin:0 32px 28px;padding:22px 28px;display:flex;gap:32px;align-items:center;justify-content:space-between;flex-wrap:wrap;
  background:
    radial-gradient(ellipse at 15% 5%, rgba(255,245,220,.06) 0%, transparent 45%),
    linear-gradient(168deg,#363733 0%,#2a2b27 38%,#1e1f1b 75%,#15160f 100%);
  box-shadow:
    inset 0 1px 0 rgba(255,245,220,.22),
    inset 0 -2px 0 rgba(0,0,0,.95),
    inset -2px -2px 4px rgba(0,0,0,.5),
    0 6px 14px rgba(0,0,0,.55),
    0 0 0 1px rgba(0,0,0,.85);
">
  <!-- play -->
  <button
    type="button"
    onclick={togglePlay}
    aria-label={playing ? 'Stop' : 'Play'}
    style="
      width:96px;height:96px;border-radius:50%;border:0;cursor:pointer;
      background:
        radial-gradient(ellipse at 28% 22%, rgba(255,250,235,.55) 0%, transparent 45%),
        radial-gradient(circle at 50% 50%, {playing ? '#e8782b' : '#ffc339'} 0%, {playing ? '#a04018' : '#c09028'} 60%, #2a1808 100%);
      box-shadow:
        0 0 18px {playing ? 'rgba(232,120,43,.55)' : 'rgba(255,195,57,.45)'},
        0 0 36px {playing ? 'rgba(232,120,43,.25)' : 'rgba(255,195,57,.22)'},
        inset 0 2px 0 rgba(255,255,210,.55),
        inset 0 -3px 4px rgba(0,0,0,.5),
        0 0 0 2px rgba(0,0,0,.85),
        0 0 0 4px rgba(255,245,220,.12),
        2px 4px 8px rgba(0,0,0,.7);
      display:flex;align-items:center;justify-content:center;color:#1a1400;
      transition:transform 80ms;
    "
    onmousedown={(e) => (e.currentTarget as HTMLElement).style.transform = 'translateY(2px)'}
    onmouseup={(e) => (e.currentTarget as HTMLElement).style.transform = ''}
    onmouseleave={(e) => (e.currentTarget as HTMLElement).style.transform = ''}
  >
    {#if playing}
      <svg width="28" height="28" viewBox="0 0 28 28" aria-hidden="true">
        <rect x="6" y="5" width="6" height="18" fill="currentColor"/>
        <rect x="16" y="5" width="6" height="18" fill="currentColor"/>
      </svg>
    {:else}
      <svg width="32" height="32" viewBox="0 0 32 32" aria-hidden="true">
        <polygon points="9,5 26,16 9,27" fill="currentColor"/>
      </svg>
    {/if}
  </button>

  <!-- BPM big knob -->
  <div style="display:flex;align-items:flex-end;gap:14px;">
    <Knob
      label="BPM"
      value={$configuratorStore.bpm}
      min={60}
      max={300}
      step={1}
      size="lg"
      onChange={(v) => configuratorStore.update(s => ({ ...s, bpm: v }))}
    />
    <div class="vstack" style="gap:6px;align-items:flex-start;">
      <CrtChip cap="LOADED" value={$configuratorStore.pattern.name.toUpperCase()} bright />
      <CrtChip cap="QUEUE" value={`${$sessionStore.items.length} PATTERN${$sessionStore.items.length === 1 ? '' : 'S'}`} />
    </div>
  </div>

  <!-- master + export -->
  <div class="hstack" style="gap:18px;">
    <Knob
      label="Master"
      unit="%"
      value={masterVol}
      min={0}
      max={100}
      step={1}
      size="sm"
      onChange={(v) => transportStore.update(s => ({ ...s, masterVolume: v }))}
    />

    <div class="vstack" style="gap:8px;align-items:flex-end;">
      <button class="btn primary" onclick={exportNow} disabled={exporting}>
        <LED mode="active" />
        {exporting ? 'EXPORTING…' : 'EXPORT MIDI'}
      </button>
      <div class="hstack" style="gap:8px;">
        <button class="btn sm" onclick={() => addToSession()}>+ QUEUE</button>
        {#if $sessionStore.items.length > 0}
          <button class="btn sm warn" onclick={clearSession}>CLEAR</button>
        {/if}
      </div>
      {#if !$isRegistered}
        <button class="btn sm" onclick={onUpgradeRequest}>
          {remaining > 0 ? `TRIAL · ${remaining} EXPORT${remaining === 1 ? '' : 'S'} LEFT` : 'TRIAL LIMIT · BUY'}
        </button>
      {/if}
    </div>
  </div>
</div>

<!-- footer hint -->
<div style="padding:0 32px 18px;text-align:center;font-family:'Barlow Condensed',sans-serif;font-size:10px;letter-spacing:.22em;color:var(--color-text-dim);text-transform:uppercase;">
  Hand-built in Pennsylvania. Outputs MIDI for any DAW.
</div>
