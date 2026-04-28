<script lang="ts">
  import type { SessionItem } from '../lib/types'
  import { removeFromSession, reorderSession } from '../lib/stores/session'
  import { configuratorStore } from '../lib/stores/configurator'
  import { exportSingle } from '../lib/midi-engine'
  import CrtChip from './chassis/CrtChip.svelte'

  interface Props {
    item: SessionItem
    index: number
    total: number
    isActive?: boolean
  }
  let { item, index, total, isActive = false }: Props = $props()

  function loadIntoConfigurator() {
    configuratorStore.set(structuredClone(item.config))
  }

  function downloadMidi(e: MouseEvent) {
    e.stopPropagation()
    const blob = exportSingle(item)
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${item.label.replace(/[^a-zA-Z0-9_-]/g, '-').toLowerCase()}.mid`
    a.click()
    URL.revokeObjectURL(url)
  }

  function remove(e: MouseEvent) {
    e.stopPropagation()
    removeFromSession(item.id)
  }

  const tag = $derived.by(() => {
    const v = item.config.dynamics.velocityMode
    if (v === 0) return 'SOFT'
    if (v === 2) return 'HARD'
    return 'MID'
  })
  const meta = $derived(
    `${tag} · HUM ${item.config.dynamics.humanize} · FILL ${item.config.fill.enabled ? 'ON' : 'OFF'}`
  )
  const tsShort = $derived(item.config.timeSignature.name.split(' ')[0])
  const name = $derived(
    `${item.label.toUpperCase().replace(/\s+/g, '_').slice(0, 18)} · ${tsShort} @${item.config.bpm}`
  )
</script>

<div class="sess-row {isActive ? 'active' : ''}" onclick={loadIntoConfigurator} role="button" tabindex="0" onkeydown={(e) => e.key === 'Enter' && loadIntoConfigurator()}>
  <span class="drag-handle">⁞⁞</span>
  <div>
    <div class="sess-name">{name}</div>
    <div class="sess-meta">{meta}</div>
  </div>
  <CrtChip value={tag} fontSize={12} />
  <button class="icon-btn" title="Move up" onclick={(e) => { e.stopPropagation(); reorderSession(item.id, Math.max(0, index - 1)); }} disabled={index === 0}>
    <svg width="12" height="12" viewBox="0 0 16 16" stroke="currentColor" stroke-width="1.6" fill="none"><path d="M8 12V4m0 0L3 9m5-5l5 5"/></svg>
  </button>
  <button class="icon-btn" title="Download" onclick={downloadMidi}>
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M8 1v10m0 0l-4-4m4 4l4-4M2 14h12"/></svg>
  </button>
  <button class="icon-btn warn" title="Delete" onclick={remove}>
    <svg width="12" height="12" viewBox="0 0 16 16" stroke="currentColor" stroke-width="1.6" fill="none"><path d="M3 3l10 10M13 3L3 13"/></svg>
  </button>
</div>
