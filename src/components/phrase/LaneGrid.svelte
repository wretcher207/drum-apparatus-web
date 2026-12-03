<script lang="ts">
  import type { KitPiece, Lane, Phrase, StepEvent } from '../../lib/types'
  import type { BlockSlot, CompiledPhrase } from '../../lib/phrase'
  import {
    barIndex, nextChar, removeLane, selectBlock, setBarChar, setLaneFollow, setLanePiece, setTemplateChar,
    templateOf, toggleLaneMute, type EditMode,
  } from '../../lib/stores/phrase'
  import { CYMBAL_PIECE_OPTIONS, tintOf } from './layout'

  let { phrase, compiled, slots, stepsInBar, editMode, playhead, onHint }: {
    phrase: Phrase
    compiled: CompiledPhrase
    slots: BlockSlot[]
    stepsInBar: number
    editMode: EditMode
    playhead: number   // global step being played, -1 when stopped
    onHint: (text: string) => void
  } = $props()

  const steps = $derived(Array.from({ length: compiled.spanSteps }, (_, i) => i))

  // Which block slot each global step belongs to
  const slotAt = $derived.by(() => {
    const map: (BlockSlot | undefined)[] = new Array(compiled.spanSteps)
    for (const slot of slots) for (let i = 0; i < slot.played; i++) map[slot.start + i] = slot
    return map
  })
  const blockStarts = $derived(new Set(slots.map(s => s.start)))

  // Compiled hits per lane, so the grid shows what will actually play
  const hits = $derived.by(() => {
    const out: Record<string, Map<number, StepEvent>> = {}
    for (const lane of phrase.lanes) {
      const map = new Map<number, StepEvent>()
      for (const e of compiled.laneSteps[lane.id] ?? []) if (!map.has(e.step)) map.set(e.step, e)
      out[lane.id] = map
    }
    return out
  })

  const LABEL: Record<Lane['kind'], string> = { kick: 'Kick', snare: 'Snare', cymbal: 'Cymbal', tom: 'Toms', aux: 'Aux' }

  function cellText(ev: StepEvent | undefined): string {
    if (!ev) return ''
    if (ev.piece.startsWith('TOM_')) return ev.piece.slice(4)
    if (ev.articulation === 'flam') return 'f'
    return ''
  }

  function onCell(lane: Lane, step: number, shift: boolean) {
    if (lane.follow === 'bar') {
      const n = lane.barNotation || '-'.repeat(stepsInBar)
      const current = n[barIndex(n, step, stepsInBar)] ?? '-'
      setBarChar(lane.id, step, stepsInBar, nextChar(lane.kind, current, editMode, shift))
      onHint('Edits every bar')
      return
    }
    const slot = slotAt[step]
    if (!slot) return
    const offset = step - slot.start
    const current = templateOf(phrase, slot.type, lane)[offset] ?? '-'
    setTemplateChar(slot.type, lane.id, offset, nextChar(lane.kind, current, editMode, shift))
    selectBlock(slot.seqIndex)
    onHint(`Edits every ${slot.type}`)
  }
</script>

{#each phrase.lanes as lane (lane.id)}
  {@const laneHits = hits[lane.id]}
  {@const hasPiece = lane.kind === 'cymbal' || lane.kind === 'aux'}
  <div class="pb-lane {lane.muted ? 'muted' : ''}" role="row" aria-label="{LABEL[lane.kind]} lane">
    <div class="pb-lane-head">
      {#if hasPiece}
        <select
          class="pb-select pb-lane-piece"
          value={lane.piece ?? 'RIDE_TIP'}
          aria-label="{LABEL[lane.kind]} lane piece"
          onchange={(e) => setLanePiece(lane.id, (e.target as HTMLSelectElement).value as KitPiece)}
        >
          {#each CYMBAL_PIECE_OPTIONS as opt}
            <option value={opt.value}>{opt.label}</option>
          {/each}
        </select>
      {:else}
        <span class="pb-lane-name">{LABEL[lane.kind]}</span>
      {/if}
      <div class="pb-mini-group" role="radiogroup" aria-label="{LABEL[lane.kind]} lane follows">
        <button
          type="button"
          class="pb-mini {lane.follow === 'phrase' ? 'on' : ''}"
          role="radio"
          aria-checked={lane.follow === 'phrase'}
          onclick={() => setLaneFollow(lane.id, 'phrase', stepsInBar)}
        >PHRASE</button>
        <button
          type="button"
          class="pb-mini {lane.follow === 'bar' ? 'on' : ''}"
          role="radio"
          aria-checked={lane.follow === 'bar'}
          onclick={() => setLaneFollow(lane.id, 'bar', stepsInBar)}
        >BAR</button>
      </div>
      <button
        type="button"
        class="pb-mini {lane.muted ? 'warn' : ''}"
        aria-pressed={lane.muted}
        aria-label="Mute {LABEL[lane.kind]} lane"
        title="Mute"
        onclick={() => toggleLaneMute(lane.id)}
      >M</button>
      {#if hasPiece}
        <button
          type="button"
          class="pb-mini"
          aria-label="Remove {LABEL[lane.kind]} lane"
          title="Remove lane"
          onclick={() => removeLane(lane.id)}
        >×</button>
      {/if}
    </div>
    <div class="pb-cells">
      {#each steps as step}
        {@const ev = laneHits.get(step)}
        {@const slot = slotAt[step]}
        <button
          type="button"
          class="pb-cell {lane.follow === 'phrase' ? 'phrase' : ''} {ev ? 'on' : ''} {ev ? ev.articulation : ''} {hasPiece ? 'cym' : ''} {step % stepsInBar === 0 ? 'bar' : blockStarts.has(step) ? 'blk' : ''} {playhead === step ? 'playing' : ''}"
          style={lane.follow === 'phrase' && slot ? `--pb-tint:${tintOf(phrase, slot.type)};` : undefined}
          aria-label="{LABEL[lane.kind]} step {step + 1} {ev ? 'on' : 'empty'}"
          aria-pressed={!!ev}
          onclick={(e) => onCell(lane, step, e.shiftKey)}
        >{cellText(ev)}</button>
      {/each}
    </div>
  </div>
{/each}
