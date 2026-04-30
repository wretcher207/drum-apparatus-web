<script lang="ts">
  import type { KitPiece, StepEvent } from '../lib/types'
  import { KIT_PIECE_LABELS } from '../lib/constants/kit-pieces'
  import GridCell from './GridCell.svelte'

  interface Props {
    piece: KitPiece
    steps: number
    events: StepEvent[]
    currentStep?: number
    onToggleStep: (step: number) => void
    onCycleVelocity: (step: number) => void
  }

  let { piece, steps, events, currentStep = -1, onToggleStep, onCycleVelocity }: Props = $props()

  function getEventAtStep(step: number): StepEvent | undefined {
    return events.find(e => e.step === step && e.piece === piece)
  }

  const hasAny = $derived(events.some(e => e.piece === piece))
</script>

<div class="seq-row" style="grid-template-columns: repeat({steps}, minmax(0,1fr));">
  {#each Array(steps) as _, i}
    {@const event = getEventAtStep(i)}
    <GridCell
      active={!!event}
      velocity={event?.velocity ?? 0}
      onToggle={() => onToggleStep(i)}
      onVelocityCycle={() => onCycleVelocity(i)}
      isBeat={(i + 1) % 4 === 0}
      isPlaying={i === currentStep}
    />
  {/each}
</div>
