<script lang="ts">
  import { libraryStore } from '../lib/stores/library'
  import { configuratorStore, loadGroove } from '../lib/stores/configurator'
  import { sessionStore, addToSession, clearSession } from '../lib/stores/session'
  import { transportStore } from '../lib/stores/transport'
  import { startTransport, stopTransport } from '../lib/audio/scheduler'
  import { setMasterVolume } from '../lib/audio/engine'
  import { isRegistered, trialExportsRemaining, consumeTrialExport } from '../lib/license/gate'
  import { exportSession, exportSingle } from '../lib/midi-engine'
  import { POWER_HAND_OPTIONS } from '../lib/constants/power-hand'
  import { viewModeStore } from '../lib/stores/view'
  import type { Groove, KitPiece } from '../lib/types'

  let { onUpgradeRequest }: { onUpgradeRequest: () => void } = $props()

  // ── Genre / vibe state ─────────────────────────────────────────────
  let selectedGenre = $state($libraryStore.presets[0]?.category ?? 'DEATH METAL')
  let selectedGrooveName = $state('')

  const currentGenre = $derived(
    $libraryStore.presets.find(g => g.category === selectedGenre)
  )

  // ── Transport ───────────────────────────────────────────────────────
  const playing = $derived($transportStore.playing)
  const masterVol = $derived($transportStore.masterVolume)
  $effect(() => { setMasterVolume(masterVol) })
  function togglePlay() { if (playing) stopTransport(); else startTransport() }

  // ── Groove selection ────────────────────────────────────────────────
  function selectGroove(groove: Groove) {
    if (groove.kickNotation === undefined || groove.snareNotation === undefined) return
    selectedGrooveName = groove.name
    // Reset overlays when switching grooves
    kickOverlay = ''
    snareOverlay = ''
    loadGroove(groove.kickNotation, groove.snareNotation, groove.name, groove.category, groove.cymbalNotation, groove.cymbalPiece)
  }

  // ── Export ───────────────────────────────────────────────────────────
  let exporting = $state(false)
  let trialTick = $state(0)
  const remaining = $derived.by(() => { trialTick; return trialExportsRemaining() })

  async function exportNow() {
    if (!$isRegistered && remaining <= 0) { onUpgradeRequest(); return }
    if (!consumeTrialExport()) { onUpgradeRequest(); return }
    trialTick++
    exporting = true
    try {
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

  // ── Overlay helpers ─────────────────────────────────────────────────
  let kickOverlay = $state($configuratorStore.overlay.kick)
  let snareOverlay = $state($configuratorStore.overlay.snare)

  function applyOverlays() {
    configuratorStore.update(s => ({
      ...s,
      overlay: {
        kick: kickOverlay.trim().toUpperCase(),
        snare: snareOverlay.trim().toUpperCase(),
      }
    }))
  }

  function clearOverlays() {
    kickOverlay = ''
    snareOverlay = ''
    configuratorStore.update(s => ({ ...s, overlay: { kick: '', snare: '' } }))
  }

  // ── Power hand helpers ───────────────────────────────────────────────
  let phInstrument = $state<KitPiece>($configuratorStore.powerHand.instrument)
  let phVelocity = $state($configuratorStore.powerHand.velocity)

  function applyPowerHand() {
    configuratorStore.update(s => ({
      ...s,
      powerHand: { ...s.powerHand, instrument: phInstrument, velocity: phVelocity }
    }))
  }

  const phOption = $derived(POWER_HAND_OPTIONS.find(o => o.piece === phInstrument))

  // ── BPM ─────────────────────────────────────────────────────────────
  function setBpm(b: number) {
    configuratorStore.update(s => ({ ...s, bpm: b }))
  }
</script>

<div class="product">
  <!-- ═══ HEADER ═══════════════════════════════════════════════════════ -->
  <header class="product-header">
    <div style="display:flex;align-items:center;gap:14px;">
      <div class="product-logo">
        <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
          <circle cx="14" cy="14" r="13" stroke="currentColor" stroke-width="1.5"/>
          <circle cx="14" cy="14" r="6" fill="currentColor" opacity=".9"/>
          <circle cx="14" cy="14" r="2" fill="currentColor"/>
        </svg>
        <span>DEAD PIXEL DRUM APPARATUS</span>
      </div>
      <div class="seg" role="radiogroup" aria-label="View mode">
        <button
          type="button"
          class="seg-btn active"
          onclick={() => viewModeStore.set('simple')}
          role="radio"
          aria-checked={true}
        >Simple</button>
        <button
          type="button"
          class="seg-btn"
          onclick={() => viewModeStore.set('studio')}
          role="radio"
          aria-checked={false}
        >Studio</button>
      </div>
    </div>
    <div class="product-tagline">PREMIUM GROOVE ENGINE · MK II</div>
  </header>

  <!-- ═══ MAIN CONTENT ════════════════════════════════════════════════ -->
  <div class="product-body">

    <!-- LEFT: Genre + Groove Browser -->
    <aside class="browser">
      <div class="browser-label">GENRE</div>
      <div class="genre-list">
        {#each $libraryStore.presets as genre}
          <button
            type="button"
            class="genre-btn {selectedGenre === genre.category ? 'active' : ''}"
            onclick={() => { selectedGenre = genre.category; selectedGrooveName = '' }}
          >
            {genre.category}
            <span class="genre-count">{genre.grooves.length}</span>
          </button>
        {/each}
      </div>

      {#if currentGenre}
        <div class="browser-label" style="margin-top:20px;">GROOVE</div>
        <div class="groove-list">
          {#each currentGenre.grooves as groove}
            <button
              type="button"
              class="groove-btn {selectedGrooveName === groove.name ? 'active' : ''}"
              onclick={() => selectGroove(groove)}
            >
              <span class="groove-name">{groove.name}</span>
              <span class="groove-notation">
                {groove.kickNotation ?? ''} / {groove.snareNotation ?? ''}
              </span>
            </button>
          {/each}
        </div>
      {/if}
    </aside>

    <!-- CENTER: Pattern + Overlays -->
    <main class="pattern-area">

      <!-- Loaded pattern display -->
      {#if selectedGrooveName || $configuratorStore.pattern.name}
        <div class="pattern-display">
          <div class="pattern-name">
            {$configuratorStore.pattern.name || selectedGrooveName || '—'}
          </div>
          <div class="pattern-notation-row">
            <div class="notation-block">
              <div class="notation-label">KICK</div>
              <div class="notation-text">{$configuratorStore.pattern.kickNotation ?? '—'}</div>
            </div>
            <div class="notation-divider"></div>
            <div class="notation-block">
              <div class="notation-label">SNARE</div>
              <div class="notation-text">{$configuratorStore.pattern.snareNotation ?? '—'}</div>
            </div>
          </div>
        </div>
      {/if}

      <!-- Kick + Snare Overlay Inputs -->
      <div class="overlay-section">
        <div class="section-label">
          <svg width="10" height="10" viewBox="0 0 10 10" fill="currentColor"><circle cx="5" cy="5" r="4"/></svg>
          KICK &amp; SNARE OVERLAY — ADDS HITS WITHOUT CHANGING THE GROOVE
        </div>
        <div class="overlay-grid">
          <div class="overlay-field">
            <div class="overlay-field-label">+ KICK</div>
            <input
              class="overlay-txt"
              bind:value={kickOverlay}
              placeholder="K--K--K--K--K--K--"
              maxlength={32}
              onblur={applyOverlays}
            />
            <div class="overlay-hint">K = hard · k = ghost · - = space</div>
          </div>
          <div class="overlay-field">
            <div class="overlay-field-label">+ SNARE</div>
            <input
              class="overlay-txt"
              bind:value={snareOverlay}
              placeholder="--S--------S------"
              maxlength={32}
              onblur={applyOverlays}
            />
            <div class="overlay-hint">S = backbeat · s = ghost · - = space</div>
          </div>
        </div>
        {#if kickOverlay || snareOverlay || $configuratorStore.overlay.kick || $configuratorStore.overlay.snare}
          <button type="button" class="clear-btn" onclick={clearOverlays}>
            CLEAR OVERLAYS
          </button>
        {/if}
      </div>

      <!-- Power Hand -->
      <div class="powerhand-section">
        <div class="section-label">
          <svg width="10" height="10" viewBox="0 0 10 10" fill="currentColor"><circle cx="5" cy="5" r="4"/></svg>
          POWER HAND — CYMBAL/RIDE PATTERN
        </div>
        <div class="ph-row">
          <div class="ph-field">
            <div class="overlay-field-label">INSTRUMENT</div>
            <select
              class="ph-select"
              bind:value={phInstrument}
              onchange={applyPowerHand}
            >
              {#each POWER_HAND_OPTIONS as opt}
                <option value={opt.piece}>{opt.name}</option>
              {/each}
            </select>
          </div>
          <div class="ph-field">
            <div class="overlay-field-label">VELOCITY</div>
            <div class="vel-row">
              <input
                type="range"
                class="vel-slider"
                min={40}
                max={127}
                bind:value={phVelocity}
                onchange={applyPowerHand}
              />
              <span class="vel-value">{phVelocity}</span>
            </div>
          </div>
        </div>
        {#if phOption?.variance}
          <div class="ph-hint">Variance: {phOption.varianceLabel} · {phOption.variance.join(', ')}</div>
        {/if}
      </div>

    </main>

    <!-- RIGHT: Transport + Export -->
    <aside class="transport-panel">

      <!-- BPM -->
      <div class="bpm-block">
        <div class="bpm-label">BPM</div>
        <input
          type="number"
          class="bpm-input"
          min={60}
          max={300}
          value={$configuratorStore.bpm}
          onchange={(e) => setBpm(parseInt((e.target as HTMLInputElement).value))}
        />
        <div class="bpm-presets">
          {#each [80, 100, 120, 140, 160, 180] as b}
            <button type="button" class="bpm-preset {$configuratorStore.bpm === b ? 'active' : ''}" onclick={() => setBpm(b)}>{b}</button>
          {/each}
        </div>
      </div>

      <!-- Loop length -->
      <div class="loop-block">
        <div class="loop-label">LOOP LENGTH</div>
        <div class="loop-btns">
          {#each [1, 2, 4, 8] as n}
            <button
              type="button"
              class="loop-btn {$configuratorStore.loopLength === n ? 'active' : ''}"
              onclick={() => configuratorStore.update(s => ({ ...s, loopLength: n }))}
            >{n} BAR{n > 1 ? 'S' : ''}</button>
          {/each}
        </div>
      </div>

      <!-- Play -->
      <button
        type="button"
        class="play-btn {playing ? 'playing' : ''}"
        onclick={togglePlay}
        aria-label={playing ? 'Stop' : 'Play'}
      >
        {#if playing}
          <svg width="22" height="22" viewBox="0 0 22 22"><rect x="4" y="3" width="5" height="16" fill="currentColor"/><rect x="13" y="3" width="5" height="16" fill="currentColor"/></svg>
        {:else}
          <svg width="22" height="22" viewBox="0 0 22 22"><polygon points="5,3 19,11 5,19" fill="currentColor"/></svg>
        {/if}
      </button>

      <!-- Session queue -->
      <div class="queue-block">
        <div class="queue-label">SESSION QUEUE</div>
        <div class="queue-count">{$sessionStore.items.length} PATTERN{$sessionStore.items.length !== 1 ? 'S' : ''}</div>
        <div class="queue-btns">
          <button type="button" class="action-btn" onclick={addToSession}>+ QUEUE</button>
          {#if $sessionStore.items.length > 0}
            <button type="button" class="action-btn warn" onclick={clearSession}>CLEAR</button>
          {/if}
        </div>
      </div>

      <!-- Export -->
      <div class="export-block">
        <div class="export-label">EXPORT</div>
        {#if !$isRegistered}
          <button type="button" class="trial-btn" onclick={onUpgradeRequest}>
            {remaining > 0 ? `TRIAL · ${remaining} LEFT` : 'TRIAL EXPIRED · BUY'}
          </button>
        {/if}
        <button
          type="button"
          class="export-btn {exporting ? 'loading' : ''}"
          onclick={exportNow}
          disabled={exporting}
        >
          {#if exporting}
            EXPORTING…
          {:else}
            <svg width="14" height="14" viewBox="0 0 14 14" fill="currentColor"><path d="M7 1v8M3 6l4 4 4-4M1 11h12v2H1z"/></svg>
            {$sessionStore.items.length > 0 ? `EXPORT ${$sessionStore.items.length} PATTERNS` : 'EXPORT MIDI'}
          {/if}
        </button>
        {#if $sessionStore.items.length > 0}
          <div class="export-format">
            FORMAT: ZIP · CHANNEL 10
          </div>
        {/if}
      </div>

    </aside>
  </div>

  <!-- ═══ FOOTER ═════════════════════════════════════════════════════ -->
  <footer class="product-footer">
    GROOVE FIXTURE · 43 GROOVES · 12 GENRES · DEATH METAL · DEAD PIXEL DESIGN · PENNSYLVANIA
  </footer>
</div>

<style>
  .product {
    display: flex;
    flex-direction: column;
    height: 100vh;
    background: var(--bg);
    color: var(--bone);
    font-family: 'Inter', system-ui, sans-serif;
    font-size: 13px;
    overflow: hidden;
  }

  .product-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0 28px;
    height: 68px;
    border-bottom: 1px solid var(--border);
    background: var(--panel);
    flex-shrink: 0;
  }
  .product-logo {
    display: flex;
    align-items: center;
    gap: 12px;
    font-family: 'Barlow Condensed', sans-serif;
    font-weight: 700;
    font-size: 14px;
    letter-spacing: .22em;
    color: var(--slime);
    text-transform: uppercase;
  }
  .product-tagline {
    font-family: 'Barlow Condensed', sans-serif;
    font-size: 11px;
    letter-spacing: .22em;
    color: var(--ash-dim);
    text-transform: uppercase;
  }

  .product-body {
    display: grid;
    grid-template-columns: 220px 1fr 260px;
    flex: 1;
    min-height: 0;
    overflow: hidden;
  }

  .browser {
    border-right: 1px solid var(--border);
    padding: 20px 16px;
    overflow-y: auto;
  }
  .browser-label {
    font-family: 'Barlow Condensed', sans-serif;
    font-size: 10px;
    letter-spacing: .3em;
    color: var(--slime-muted);
    text-transform: uppercase;
    margin-bottom: 8px;
  }
  .genre-list { display: flex; flex-direction: column; gap: 2px; }
  .genre-btn {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 8px 10px;
    background: transparent;
    border: 1px solid transparent;
    border-radius: 3px;
    color: var(--ash-dim);
    font-family: 'Barlow Condensed', sans-serif;
    font-size: 13px;
    letter-spacing: .1em;
    text-transform: uppercase;
    cursor: pointer;
    text-align: left;
    transition: all 120ms;
  }
  .genre-btn:hover { color: var(--bone); background: var(--panel-raised); }
  .genre-btn.active {
    color: var(--bg);
    background: var(--slime);
    border-color: var(--slime);
    font-weight: 700;
  }
  .genre-count {
    font-size: 10px;
    opacity: .6;
    font-family: 'Inter', sans-serif;
    text-transform: none;
    letter-spacing: 0;
  }
  .genre-btn.active .genre-count { opacity: .7; }

  .groove-list { display: flex; flex-direction: column; gap: 2px; margin-top: 2px; }
  .groove-btn {
    padding: 8px 10px;
    background: transparent;
    border: 1px solid transparent;
    border-radius: 3px;
    cursor: pointer;
    text-align: left;
    transition: all 100ms;
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  .groove-btn:hover { background: var(--panel-raised); border-color: var(--hairline); }
  .groove-btn.active { background: var(--slime-black); border-color: var(--slime-dim); }
  .groove-name {
    font-family: 'Barlow Condensed', sans-serif;
    font-size: 12px;
    letter-spacing: .08em;
    color: var(--ash);
    text-transform: uppercase;
  }
  .groove-btn.active .groove-name { color: var(--slime-soft); }
  .groove-notation {
    font-family: 'JetBrains Mono', monospace;
    font-size: 9px;
    color: var(--ash-dead);
    letter-spacing: .04em;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .pattern-area {
    padding: 20px 28px;
    display: flex;
    flex-direction: column;
    gap: 20px;
    overflow-y: auto;
  }

  .pattern-display {
    background: var(--panel);
    border: 1px solid var(--border);
    border-radius: 4px;
    padding: 16px 20px;
  }
  .pattern-name {
    font-family: 'Barlow Condensed', sans-serif;
    font-weight: 700;
    font-size: 22px;
    letter-spacing: .1em;
    color: var(--slime);
    text-transform: uppercase;
    margin-bottom: 12px;
  }
  .pattern-notation-row { display: flex; align-items: center; gap: 16px; }
  .notation-block { flex: 1; }
  .notation-label {
    font-family: 'Barlow Condensed', sans-serif;
    font-size: 10px;
    letter-spacing: .25em;
    color: var(--ash-dim);
    text-transform: uppercase;
    margin-bottom: 4px;
  }
  .notation-text {
    font-family: 'JetBrains Mono', monospace;
    font-size: 16px;
    color: var(--bone);
    letter-spacing: .15em;
  }
  .notation-divider { width: 1px; height: 32px; background: var(--hairline); }

  .overlay-section, .powerhand-section {
    background: var(--panel);
    border: 1px solid var(--border);
    border-radius: 4px;
    padding: 16px 20px;
  }
  .section-label {
    display: flex;
    align-items: center;
    gap: 8px;
    font-family: 'Barlow Condensed', sans-serif;
    font-size: 10px;
    letter-spacing: .28em;
    color: var(--slime-muted);
    text-transform: uppercase;
    margin-bottom: 14px;
  }
  .overlay-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
  .overlay-field { display: flex; flex-direction: column; gap: 5px; }
  .overlay-field-label {
    font-family: 'Barlow Condensed', sans-serif;
    font-size: 11px;
    letter-spacing: .2em;
    color: var(--ash);
    text-transform: uppercase;
  }
  .overlay-txt {
    background: var(--bg-elevated);
    border: 1px solid var(--hairline);
    border-radius: 3px;
    color: var(--bone);
    font-family: 'JetBrains Mono', monospace;
    font-size: 14px;
    letter-spacing: .12em;
    padding: 8px 12px;
    outline: none;
    transition: border-color 120ms;
  }
  .overlay-txt:focus { border-color: var(--slime-dim); }
  .overlay-txt::placeholder { color: var(--ash-dead); }
  .overlay-hint { font-size: 10px; color: var(--ash-dim); letter-spacing: .04em; font-family: 'JetBrains Mono', monospace; }
  .clear-btn {
    margin-top: 12px;
    background: transparent;
    border: 1px solid var(--ash-dead);
    border-radius: 3px;
    color: var(--ash-dim);
    font-family: 'Barlow Condensed', sans-serif;
    font-size: 10px;
    letter-spacing: .2em;
    padding: 5px 12px;
    cursor: pointer;
    transition: all 100ms;
  }
  .clear-btn:hover { border-color: var(--danger); color: var(--danger); }

  .ph-row { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-top: 14px; }
  .ph-field { display: flex; flex-direction: column; gap: 5px; }
  .ph-select {
    background: var(--bg-elevated);
    border: 1px solid var(--hairline);
    border-radius: 3px;
    color: var(--bone);
    font-family: 'Barlow Condensed', sans-serif;
    font-size: 13px;
    letter-spacing: .06em;
    padding: 8px 10px;
    outline: none;
    cursor: pointer;
    transition: border-color 120ms;
  }
  .ph-select:focus { border-color: var(--slime-dim); }
  .vel-row { display: flex; align-items: center; gap: 10px; }
  .vel-slider { flex: 1; accent-color: var(--slime); cursor: pointer; }
  .vel-value { font-family: 'JetBrains Mono', monospace; font-size: 13px; color: var(--slime-soft); min-width: 28px; text-align: right; }
  .ph-hint { margin-top: 8px; font-size: 10px; color: var(--ash-dim); letter-spacing: .04em; font-family: 'JetBrains Mono', monospace; }

  .transport-panel {
    border-left: 1px solid var(--border);
    padding: 20px 18px;
    display: flex;
    flex-direction: column;
    gap: 20px;
    overflow-y: auto;
  }

  .bpm-block { display: flex; flex-direction: column; gap: 8px; }
  .bpm-label, .loop-label, .queue-label, .export-label {
    font-family: 'Barlow Condensed', sans-serif;
    font-size: 10px;
    letter-spacing: .28em;
    color: var(--slime-muted);
    text-transform: uppercase;
  }
  .bpm-input {
    background: var(--bg-elevated);
    border: 1px solid var(--hairline);
    border-radius: 3px;
    color: var(--bone);
    font-family: 'JetBrains Mono', monospace;
    font-size: 28px;
    font-weight: 700;
    padding: 8px 12px;
    text-align: center;
    outline: none;
    width: 100%;
    transition: border-color 120ms;
  }
  .bpm-input:focus { border-color: var(--slime-dim); }
  .bpm-presets { display: flex; gap: 4px; flex-wrap: wrap; }
  .bpm-preset {
    background: var(--panel-raised);
    border: 1px solid var(--hairline);
    border-radius: 3px;
    color: var(--ash-dim);
    font-family: 'Barlow Condensed', sans-serif;
    font-size: 11px;
    letter-spacing: .06em;
    padding: 4px 8px;
    cursor: pointer;
    transition: all 100ms;
  }
  .bpm-preset:hover { border-color: var(--slime-dim); color: var(--slime-soft); }
  .bpm-preset.active { background: var(--slime-deep); border-color: var(--slime-dim); color: var(--slime); font-weight: 700; }

  .loop-block { display: flex; flex-direction: column; gap: 8px; }
  .loop-btns { display: flex; gap: 4px; }
  .loop-btn {
    flex: 1;
    background: var(--panel-raised);
    border: 1px solid var(--hairline);
    border-radius: 3px;
    color: var(--ash-dim);
    font-family: 'Barlow Condensed', sans-serif;
    font-size: 11px;
    letter-spacing: .06em;
    padding: 6px 4px;
    cursor: pointer;
    transition: all 100ms;
    text-align: center;
  }
  .loop-btn:hover { border-color: var(--slime-dim); color: var(--slime-soft); }
  .loop-btn.active { background: var(--slime-deep); border-color: var(--slime-dim); color: var(--slime); font-weight: 700; }

  .play-btn {
    width: 72px;
    height: 72px;
    border-radius: 50%;
    border: 2px solid var(--hairline);
    background: var(--panel-raised);
    color: var(--slime-soft);
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    margin: 0 auto;
    transition: all 150ms;
  }
  .play-btn:hover { border-color: var(--slime-dim); box-shadow: 0 0 18px var(--glow-slime); }
  .play-btn.playing { background: var(--slime-deep); color: var(--slime); border-color: var(--slime-dim); box-shadow: 0 0 24px var(--glow-slime); }

  .queue-block { display: flex; flex-direction: column; gap: 8px; }
  .queue-count { font-family: 'JetBrains Mono', monospace; font-size: 20px; font-weight: 700; color: var(--bone); }
  .queue-btns { display: flex; gap: 6px; }
  .action-btn {
    flex: 1;
    background: var(--panel-raised);
    border: 1px solid var(--hairline);
    border-radius: 3px;
    color: var(--ash);
    font-family: 'Barlow Condensed', sans-serif;
    font-size: 12px;
    letter-spacing: .1em;
    padding: 7px 10px;
    cursor: pointer;
    transition: all 100ms;
    text-align: center;
  }
  .action-btn:hover { border-color: var(--slime-dim); color: var(--slime-soft); }
  .action-btn.warn:hover { border-color: var(--danger); color: var(--danger); }

  .export-block { display: flex; flex-direction: column; gap: 8px; margin-top: auto; }
  .trial-btn {
    background: transparent;
    border: 1px solid var(--ash-dead);
    border-radius: 3px;
    color: var(--ash-dim);
    font-family: 'Barlow Condensed', sans-serif;
    font-size: 10px;
    letter-spacing: .15em;
    padding: 6px 10px;
    cursor: pointer;
    transition: all 100ms;
  }
  .trial-btn:hover { border-color: var(--danger); color: var(--danger); }
  .export-btn {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    background: var(--slime);
    border: none;
    border-radius: 4px;
    color: var(--bg);
    font-family: 'Barlow Condensed', sans-serif;
    font-weight: 700;
    font-size: 13px;
    letter-spacing: .15em;
    padding: 12px 16px;
    cursor: pointer;
    transition: all 120ms;
  }
  .export-btn:hover:not(:disabled) { background: var(--slime-soft); box-shadow: 0 0 20px var(--glow-slime); }
  .export-btn:disabled { opacity: .5; cursor: default; }
  .export-format { font-size: 10px; color: var(--ash-dead); letter-spacing: .08em; text-align: center; font-family: 'JetBrains Mono', monospace; }

  .product-footer {
    padding: 10px 28px;
    border-top: 1px solid var(--border);
    background: var(--panel);
    font-family: 'Barlow Condensed', sans-serif;
    font-size: 10px;
    letter-spacing: .28em;
    color: var(--ash-dead);
    text-transform: uppercase;
    text-align: center;
    flex-shrink: 0;
  }
</style>
