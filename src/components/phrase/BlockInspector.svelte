<script lang="ts">
  import type { BlockModifier, KitPiece } from '../../lib/types'
  import {
    phraseStore, addModifier, defaultModifier, makeUnique, removeModifier, setBlockLength, setModifier,
    setTemplate, templateOf, type ModifierScope,
  } from '../../lib/stores/phrase'
  import { MAX_BLOCK_LENGTH } from '../../lib/phrase'
  import { CYMBAL_PIECE_OPTIONS, tintOf } from './layout'

  const phrase = $derived($phraseStore.phrase)
  const instance = $derived(phrase.sequence[$phraseStore.selected])
  const type = $derived(instance ? phrase.blocks[instance.type] : undefined)
  const phraseLanes = $derived(phrase.lanes.filter(l => l.follow === 'phrase'))
  const shared = $derived(instance ? phrase.sequence.filter(i => i.type === instance.type).length : 0)

  const KINDS: { value: BlockModifier['kind']; label: string }[] = [
    { value: 'accentFirst', label: 'Accent first hit' },
    { value: 'velocityRamp', label: 'Velocity ramp' },
    { value: 'rotate', label: 'Rotate' },
    { value: 'reverse', label: 'Reverse' },
    { value: 'density', label: 'Density' },
    { value: 'ghostFill', label: 'Ghost fill' },
    { value: 'flamFirst', label: 'Flam first snare' },
    { value: 'crashOnStart', label: 'Crash on start' },
    { value: 'mute', label: 'Mute lane' },
  ]
  const kindLabel = (kind: BlockModifier['kind']) => KINDS.find(k => k.value === kind)?.label ?? kind

  let newKind = $state<Record<ModifierScope, BlockModifier['kind']>>({ type: 'accentFirst', instance: 'reverse' })

  const LANE_NAME = { kick: 'Kick', snare: 'Snare', cymbal: 'Cymbal', tom: 'Toms', aux: 'Aux' } as const
  function laneLabel(id: string): string {
    const lane = phrase.lanes.find(l => l.id === id)
    if (!lane) return id
    const same = phrase.lanes.filter(l => l.kind === lane.kind)
    return same.length > 1 ? `${LANE_NAME[lane.kind]} ${same.indexOf(lane) + 1}` : LANE_NAME[lane.kind]
  }

  // Change one or more fields of a modifier
  function patch(scope: ModifierScope, index: number, mod: BlockModifier, fields: Record<string, unknown>) {
    setModifier(scope, index, { ...mod, ...fields } as BlockModifier)
  }
  const num = (e: Event, min: number, max: number) =>
    Math.max(min, Math.min(max, Math.round(Number((e.target as HTMLInputElement).value) || 0)))
  const val = (e: Event) => (e.target as HTMLSelectElement).value
</script>

{#snippet laneSelect(scope: ModifierScope, index: number, mod: BlockModifier, current: string, allowAll: boolean, toFields: (lane: string) => Record<string, unknown>)}
  <select class="pb-select" value={current} aria-label="Lane" onchange={(e) => patch(scope, index, mod, toFields(val(e)))}>
    {#if allowAll}<option value="all">All lanes</option>{/if}
    {#each phraseLanes as lane}
      <option value={lane.id}>{laneLabel(lane.id)}</option>
    {/each}
  </select>
{/snippet}

{#snippet modList(scope: ModifierScope, title: string, mods: BlockModifier[])}
  <div class="pb-mods">
    <div class="lbl-row">{title}</div>
    {#each mods as mod, index}
      <div class="pb-mod">
        <span class="pb-mod-name">{kindLabel(mod.kind)}</span>
        {#if mod.kind === 'accentFirst' || mod.kind === 'mute'}
          {@render laneSelect(scope, index, mod, mod.lanes[0] ?? '', false, lane => ({ lanes: [lane] }))}
        {:else if mod.kind === 'velocityRamp'}
          {@render laneSelect(scope, index, mod, mod.lane, false, lane => ({ lane }))}
          <input class="pb-num" type="number" min="1" max="200" value={mod.from} aria-label="Start percent"
            onchange={(e) => patch(scope, index, mod, { from: num(e, 1, 200) })} />
          <span class="pb-mod-unit">% to</span>
          <input class="pb-num" type="number" min="1" max="200" value={mod.to} aria-label="End percent"
            onchange={(e) => patch(scope, index, mod, { to: num(e, 1, 200) })} />
          <span class="pb-mod-unit">%</span>
        {:else if mod.kind === 'rotate'}
          {@render laneSelect(scope, index, mod, mod.lane, true, lane => ({ lane }))}
          <span class="pb-mod-unit">by</span>
          <input class="pb-num" type="number" min="-31" max="31" value={mod.by} aria-label="Steps"
            onchange={(e) => patch(scope, index, mod, { by: num(e, -31, 31) })} />
          <span class="pb-mod-unit">steps</span>
        {:else if mod.kind === 'reverse'}
          {@render laneSelect(scope, index, mod, mod.lane, true, lane => ({ lane }))}
        {:else if mod.kind === 'density'}
          {@render laneSelect(scope, index, mod, mod.lane, false, lane => ({ lane }))}
          <input class="pb-num" type="number" min="-100" max="100" value={mod.amount} aria-label="Amount"
            onchange={(e) => patch(scope, index, mod, { amount: num(e, -100, 100) })} />
          <span class="pb-mod-unit">%</span>
        {:else if mod.kind === 'ghostFill'}
          <input class="pb-num" type="number" min="0" max="100" value={mod.probability} aria-label="Chance"
            onchange={(e) => patch(scope, index, mod, { probability: num(e, 0, 100) })} />
          <span class="pb-mod-unit">% chance</span>
        {:else if mod.kind === 'crashOnStart'}
          <select class="pb-select" value={mod.piece} aria-label="Piece"
            onchange={(e) => patch(scope, index, mod, { piece: val(e) as KitPiece })}>
            {#each CYMBAL_PIECE_OPTIONS as opt}
              <option value={opt.value}>{opt.label}</option>
            {/each}
          </select>
        {/if}
        <button type="button" class="pb-mini" style="margin-left:auto;" aria-label="Remove {kindLabel(mod.kind)}"
          onclick={() => removeModifier(scope, index)}>×</button>
      </div>
    {/each}
    <div class="pb-mod pb-mod-add">
      <select class="pb-select" value={newKind[scope]} aria-label="Modifier to add"
        onchange={(e) => newKind[scope] = val(e) as BlockModifier['kind']}>
        {#each KINDS as kind}
          <option value={kind.value}>{kind.label}</option>
        {/each}
      </select>
      <button type="button" class="btn sm" onclick={() => addModifier(scope, defaultModifier(newKind[scope], phrase))}>Add</button>
    </div>
  </div>
{/snippet}

{#if instance && type}
  <div class="pb-inspector" style="--pb-tint:{tintOf(phrase, type.id)};">
    <div class="pb-inspector-top">
      <div class="pb-inspector-title">
        <span class="pb-chip">{type.id}</span>
        Block {$phraseStore.selected + 1} of {phrase.sequence.length}
      </div>
      <div class="pb-stepper" role="group" aria-label="Block length">
        <span class="lbl-row">LENGTH</span>
        <button type="button" class="pb-mini" aria-label="Shorter" disabled={type.length <= 1}
          onclick={() => setBlockLength(type.id, type.length - 1)}>−</button>
        <span class="pb-stepper-value">{type.length}</span>
        <button type="button" class="pb-mini" aria-label="Longer" disabled={type.length >= MAX_BLOCK_LENGTH}
          onclick={() => setBlockLength(type.id, type.length + 1)}>+</button>
      </div>
      <button type="button" class="btn sm" disabled={shared < 2} onclick={makeUnique}
        title="Give this block its own type so its notes can differ">Make unique</button>
    </div>

    <div class="pb-templates">
      {#each phraseLanes as lane (lane.id)}
        <label class="pb-template">
          <span class="lbl-row">{laneLabel(lane.id)}</span>
          <input
            class="overlay-input"
            style="width:{Math.max(8, type.length + 3)}ch;"
            value={templateOf(phrase, type.id, lane)}
            maxlength={type.length}
            spellcheck="false"
            onchange={(e) => setTemplate(type.id, lane.id, (e.target as HTMLInputElement).value)}
          />
        </label>
      {/each}
      {#if phraseLanes.length === 0}
        <div class="pb-note">No lane follows the phrase. Switch a lane to PHRASE to give this block a part.</div>
      {/if}
    </div>
    <div class="pb-note">K=hard k=soft S=snare s=soft g=ghost f=flam X=cymbal x=soft 1-4=toms -=rest</div>

    <div class="pb-mod-cols">
      {@render modList('type', `Every ${type.id}`, type.modifiers)}
      {@render modList('instance', 'This block only', instance.modifiers ?? [])}
    </div>
  </div>
{/if}
