<script lang="ts">
  interface Props {
    active: boolean
    velocity: number
    onToggle: () => void
    onVelocityCycle: () => void
    isBeat: boolean
    isPlaying?: boolean
  }
  let { active, velocity, onToggle, onVelocityCycle, isBeat, isPlaying = false }: Props = $props()

  function handleClick(e: MouseEvent) {
    if (e.shiftKey) onVelocityCycle()
    else onToggle()
  }

  // map velocity 0..127 to v1/v2/full
  const velCls = $derived(
    !active ? '' : velocity <= 60 ? 'v1' : velocity <= 100 ? 'v2' : ''
  )
</script>

<button
  class="seq-cell {active ? 'on' : ''} {velCls} {isBeat ? 'beat-edge' : ''} {isPlaying ? 'playing' : ''}"
  onclick={handleClick}
  title={active ? `Velocity: ${velocity}` : 'Click to activate, Shift+click for velocity'}
></button>
