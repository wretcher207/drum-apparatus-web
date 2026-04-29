# Dead Pixel Drum Apparatus — Session Handoff

**Repo:** https://github.com/wretcher207/drum-apparatus-web
**Working dir:** `C:\Users\drjr1\drum-apparatus-web`
**Live site:** https://dead-pixel-drum-apparatus.netlify.app
**Authoritative product plan:** `C:\Users\drjr1\.claude\plans\1-could-we-restructure-goofy-wombat.md`

## What this is

A Svelte 5 + Vite web app porting the Dead Pixel Drum Apparatus REAPER Lua script to the browser. Target audience: metal producers who aren't strong drum programmers. The product sits between EZdrummer (instant gratification, shallow) and Superior Drummer (deep, daunting). Three-phase redesign in progress to turn the original mechanical preset-list into a tactile instrument.

## Current state (2026-04-29)

| Phase | What | Branch | Commit | Status |
|---|---|---|---|---|
| 1 | Live audio preview — Tone.js synth fallback, TransportBar, dynamic import | `feat/audio-preview` | `c247ec6` | Shipped, user confirmed it works |
| 2a | Orb pad skeleton — Weight×Intensity SVG pad, 13 anchor presets, 2-anchor probabilistic blend | `feat/orb-pad` | `bbe432f` | Shipped |
| 2b | Math overhaul — 4-anchor smooth blending, continuous velocity, soft class penalty, no snap | `feat/orb-pad` | `f8e1777` | Shipped |
| 3 | Visual overlay (canvas/WebGL flowing field), then layout promotion + sample kit | not started | — | Pending |

User signed off on Phase 2 with: *"It goes smooth between gears but you can feel that it doesn't freely move"* — that was about Phase 2a; the math overhaul (2b) addressed it. Now it feels right but still *looks* like a chart. Next chat should focus on the **visual overlay** to make it look as fluid as it feels, before any layout/sample-kit work.

Two commits on `feat/orb-pad` are pushed but **not yet PR'd** — user's call when to open the PR.

## Stack

- **Svelte 5** (runes — `$state`, `$derived`, `$derived.by`, `$effect`) + **Vite 8**
- **Tailwind v4** (Vite plugin, no separate config)
- **Tone.js v15** for audio (lazy-loaded — ~80KB gzip excluded from initial bundle)
- **Vitest** (71 tests, all passing) + **svelte-check** (0 errors)
- **fflate** for client-side zip
- **TypeScript** throughout
- Deploys as static `dist/` to **Netlify**

## Architecture

```
UI Layer (Svelte components)
  ├── OrbPad ──┐
  ├── TransportBar ──┐
  ├── GrooveLibrary, GridEditor, Configurator, SessionQueue, ExportBar
  │             │     │
  │   Library Store   │
  │   Configurator Store ◀── loadOrbBlend(coord) writes pattern + bpm
  │   Session Store   │
  │             │     │
  └─────────────┴─────┴───────────────────────────┐
                                                  ▼
       Audio Engine (lazy)              MIDI Engine (pure)
       ├── transport.ts                 ├── pattern-parser.ts
       ├── scheduler.ts                 ├── velocity-engine.ts
       ├── sampler.ts (synth fallback)  ├── timing-engine.ts
       └── consumes resolveEvents()     ├── fill-generator.ts
                                        ├── midi-encoder.ts
                                        ├── generator.ts ── resolveEvents()
                                        └── index.ts (public API)

       Orb Interpolation
       ├── getAnchors(library)   → 13 anchor PresetGrooves
       ├── computeBlend(coord)   → top-K weights, inverse-distance²
       ├── blendPatterns(weights) → continuous-velocity Groove
       └── blendBpm(weights)     → linear lerp BPM
```

The audio scheduler re-runs `resolveEvents(state)` at each loop boundary so humanize / fill direction / power-hand variance reroll naturally — the "live drummer" feel. Orb dragging only updates `pattern` and `bpm` in the configurator store; the audio engine subscribes and reschedules.

## Anchor placement (13 anchors)

X = Weight (airy backbeat → ride-led → blast). Y = Intensity in *data coords* (0 = laid-back, 1 = aggressive). Visually, high-y renders at the top of the pad due to a Y-flip in OrbPad's SVG rendering.

| Anchor | x | y | Class | BPM |
|---|---|---|---|---|
| Funeral Crawl | 0.07 | 0.07 | straight-8 | 70 |
| Standard Half-Time | 0.15 | 0.18 | straight-8 | 100 |
| Basic Rock Beat | 0.38 | 0.12 | straight-8 | 120 |
| Metalcore Verse | 0.48 | 0.22 | straight-16 | 160 |
| D-Beat (Hardcore) | 0.78 | 0.18 | straight-8 | 180 |
| Half-Time Crushing | 0.20 | 0.45 | straight-8 | 130 |
| Half-Time Breakdown | 0.15 | 0.50 | straight-8 | 130 |
| Foundational 4/4 | 0.42 | 0.48 | straight-16 | 145 |
| Displaced Kick Grid | 0.55 | 0.52 | straight-16 | 155 |
| Tech Death Pulse | 0.78 | 0.58 | straight-16 | 190 |
| Meshuggah Cycle | 0.50 | 0.80 | straight-16 | 165 |
| Standard 16th Stream | 0.55 | 0.88 | straight-16 | 200 |
| Hammer Blast | 0.88 | 0.90 | straight-16 | 220 |

## Resuming the dev loop

```powershell
# Tests (71/71 expected)
& "C:\Program Files\nodejs\node.exe" ".\node_modules\vitest\vitest.mjs" run

# Type check (0 errors expected)
& "C:\Program Files\nodejs\node.exe" ".\node_modules\svelte-check\bin\svelte-check" --tsconfig tsconfig.json

# Production build
& "C:\Program Files\nodejs\node.exe" ".\node_modules\vite\bin\vite.js" build .

# Dev server — use the preview tool, not Bash
# preview_start name=vite-dev    (config in C:\Users\drjr1\.claude\launch.json)
```

**Windows quirk:** spawned processes don't inherit the refreshed PATH after Node was installed via winget. Always invoke `node.exe` by its absolute path `C:\Program Files\nodejs\node.exe`. The `npm` / `npx` shims fail when called from MCP-spawned processes.

## What the next chat should pick up

**Goal:** make the orb pad *look* as fluid as it feels. The math is settled; the skeleton renders correctly with axis labels and anchor dots — but it still looks like a chart, not an instrument. The user wants something Mysteria Voices-style: abstract, atmospheric, tactile.

**Recommended approach (presented to user, awaiting next-chat confirmation):**
- **Canvas (or WebGL fragment shader) overlay** that renders the actual influence field as a glow gradient. Each anchor becomes a luminous pool whose intensity falls off with distance. Pools "leak" into each other where their fields overlap. The orb is a soft luminous point with optional motion-trail residue. Subtle BPM-tied breathing pulse over the whole field. Hide axis labels / zone hints / grid lines until hover.
- Half-day of work. Don't touch the math, configurator store, or audio engine — purely additive on top.

**Lower-effort alternative** if WebGL is overkill: keep SVG, add a per-frame radial-gradient under the orb plus a fading position-trail. Feels less atmospheric but ships in an hour.

**After the visual lands:** Phase 3 — promote orb to hero layout, demote grid/configurator/legacy library to an Advanced drawer, swap synth fallback for real metal drum samples (CC0 kit, ~300-500KB compressed in `public/samples/`).

## Notes / gotchas

- **Snap is gone on purpose.** User explicitly preferred fluid over snappy. Don't reintroduce a snap radius. Anchors still reachable by clicking a dot directly (the OrbPad component handles this via `onAnchorClick`).
- **K=4 in `computeBlend`** is tuned. Lower (K=2) reintroduces gear-shift discontinuities; higher (K=6+) over-smears.
- **Velocity floor of 12** is deliberate — below this, humanize variance starts making steps flicker in/out audibly. Don't drop it lower.
- **Cross-class penalty 0.5×** is soft on purpose. The hard same-class filter from Phase 2a felt like hitting a wall when crossing zones; the soft penalty bends rather than blocks.
- **`$derived(() => fn)` vs `$derived.by(() => fn)` matters in Svelte 5.** The plain form treats the arrow function as the value; `.by(...)` unwraps it. The OrbPad `statusLabel` uses `.by(...)` and the template uses `{statusLabel}` (no parens). If you see status text not updating, this is the first thing to check.
- **OrbPad Y is flipped in rendering, not in data.** Anchor `orbCoord.y=0.07` (Funeral Crawl) renders at SVG y=93 (near visual bottom) via `(1 - y) * 100`. Mouse coords are flipped in `svgCoordFromEvent`. If you change the SVG, keep the flip consistent in both directions.
- **Tests use `>= 12` for anchor count, not exactly 12** — there are currently 13. Plan called for "starting at 12, may expand to 15."
- **Audio engine re-resolves every loop iteration** — do not cache `ResolvedEvent[]` across loops. The reroll is intentional (live-drummer humanize variance).
- **`generatePattern` is now a thin wrapper** over `resolveEvents` + the active midiMap. Don't reimplement velocity/timing/fill logic anywhere else.
- **Default model in this directory is Opus 4.7 (1M context)** — large context budget. Use the Plan agent for design questions before implementing if scope is unclear.

## Reference: full file map

| File | Purpose |
|------|---------|
| `src/app.css` | Dead Pixel Industrial design tokens, global styles |
| `src/App.svelte` | Root layout — orb above library/grid (left), configurator+session (right) |
| `src/components/OrbPad.svelte` | Weight×Intensity orb pad (Phase 2) |
| `src/components/TransportBar.svelte` | Play/stop, lazy-loads audio engine on first play (Phase 1) |
| `src/components/Header.svelte` | Brand header |
| `src/components/GrooveLibrary.svelte` | 43 preset grooves, search + categories |
| `src/components/GridEditor.svelte` + `GridCell.svelte` + `GridRow.svelte` | 28-row step sequencer |
| `src/components/TextNotation.svelte` | Kick/snare text notation inputs |
| `src/components/Configurator.svelte` | All parameter controls |
| `src/components/MidiMapEditor.svelte` | MIDI note assignment |
| `src/components/SessionQueue.svelte` + `SessionItem.svelte` | Session queue |
| `src/components/ExportBar.svelte` | Footer export-all bar |
| `src/lib/types.ts` | Shared types — KitPiece, StepEvent, Groove, ConfiguratorState, SubdivisionClass, ResolvedEvent |
| `src/lib/constants/grooves.ts` | 43 preset grooves; 13 with `orbCoord`/`subdivisionClass`/`bpm` are anchors |
| `src/lib/constants/midi-maps.ts` | 4 MIDI map presets |
| `src/lib/constants/time-signatures.ts` | Time sig presets |
| `src/lib/midi-engine/generator.ts` | `resolveEvents()` is the shared backbone for audio + MIDI |
| `src/lib/midi-engine/{velocity,timing,fill}-*.ts` | Pure modules |
| `src/lib/midi-engine/midi-encoder.ts` | SMF Type 0 binary encoder |
| `src/lib/audio-engine/transport.ts` | Tone.Transport store, `play()`/`stop()`/`teardown()` |
| `src/lib/audio-engine/scheduler.ts` | `scheduleLoop(state)` — re-resolves per loop iteration |
| `src/lib/audio-engine/sampler.ts` | Lazy synth voices via Tone.MembraneSynth/NoiseSynth/MetalSynth |
| `src/lib/orb/interpolate.ts` | `computeBlend()`, `blendPatterns()`, `blendBpm()` |
| `src/lib/stores/library.ts` | Preset + custom grooves, localStorage |
| `src/lib/stores/configurator.ts` | Active state + `loadGroove()` + `loadOrbBlend()` |
| `src/lib/stores/session.ts` | Session queue |
| `tests/*.test.ts` | 71 tests across 8 files |

## History

- 2026-04-12: Design system applied (Dead Pixel Industrial), 56 tests, deployed to Netlify
- 2026-04-16: Project split out of monorepo via `git filter-repo --subdirectory-filter drum-apparatus-web` — SHAs are rewritten from the original
- 2026-04-29 morning: Phase 1 (audio preview) shipped on `feat/audio-preview`
- 2026-04-29 afternoon: Phase 2a (orb pad skeleton) → Phase 2b (math overhaul) shipped on `feat/orb-pad`
