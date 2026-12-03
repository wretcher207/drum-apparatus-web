<script lang="ts">
  import type { Phrase } from '../../lib/types'
  import type { BlockSlot } from '../../lib/phrase'
  import { STEP_PX, tintOf } from './layout'

  let { phrase, slots, stepsInBar, spanSteps, selected, onSelect }: {
    phrase: Phrase
    slots: BlockSlot[]
    stepsInBar: number
    spanSteps: number
    selected: number
    onSelect: (seqIndex: number) => void
  } = $props()

  const bars = $derived(Array.from({ length: Math.ceil(spanSteps / stepsInBar) }, (_, i) => i))
  const resetSteps = $derived(phrase.resetEvery === 'loop' ? spanSteps : stepsInBar * phrase.resetEvery)

  function onKey(e: KeyboardEvent) {
    if (e.key === 'ArrowLeft') { e.preventDefault(); onSelect(selected - 1) }
    else if (e.key === 'ArrowRight') { e.preventDefault(); onSelect(selected + 1) }
  }
</script>

<div class="pb-strip-row">
  <div class="pb-lane-head pb-strip-head">BLOCKS</div>
  <!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
  <div
    class="pb-strip"
    style="width:{spanSteps * STEP_PX}px;"
    role="group"
    aria-label="Block strip. Left and right arrows move the selection."
    onkeydown={onKey}
  >
    {#each bars as bar}
      <div class="pb-bar-num" style="left:{bar * stepsInBar * STEP_PX}px;">{bar + 1}</div>
      {#if bar > 0}
        <div
          class="pb-strip-line {(bar * stepsInBar) % resetSteps === 0 ? 'reset' : ''}"
          style="left:{bar * stepsInBar * STEP_PX - 2}px;"
          title={(bar * stepsInBar) % resetSteps === 0 ? 'Phrase resets here' : 'Bar line'}
        ></div>
      {/if}
    {/each}
    {#each slots as slot}
      {@const type = phrase.blocks[slot.type]}
      <button
        type="button"
        class="pb-block {slot.seqIndex === selected ? 'sel' : ''} {slot.played < type.length ? 'cut' : ''}"
        style="left:{slot.start * STEP_PX}px;width:{slot.played * STEP_PX - 2}px;--pb-tint:{tintOf(phrase, slot.type)};"
        aria-pressed={slot.seqIndex === selected}
        aria-label="Block {slot.type}, {type.length} steps, starts at step {slot.start + 1}"
        title="{slot.type} {type.length}{slot.played < type.length ? ' (cut to ' + slot.played + ')' : ''}"
        onclick={() => onSelect(slot.seqIndex)}
      >{slot.type}{slot.played >= 2 ? ' ' + type.length : ''}</button>
    {/each}
  </div>
</div>
