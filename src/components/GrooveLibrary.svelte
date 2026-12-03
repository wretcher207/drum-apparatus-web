<script lang="ts">
  import { libraryStore } from '../lib/stores/library'
  import { loadGroove, loadPhrase, configuratorStore } from '../lib/stores/configurator'
  import type { Groove } from '../lib/types'

  let searchQuery = $state('')
  let expandedCategories = $state<Set<string>>(new Set())

  function toggleCategory(cat: string) {
    expandedCategories = expandedCategories.has(cat)
      ? new Set([...expandedCategories].filter(c => c !== cat))
      : new Set([...expandedCategories, cat])
  }

  function selectGroove(groove: Groove) {
    if (groove.phrase) { loadPhrase(groove.phrase); return }
    loadGroove(
      groove.kickNotation ?? '',
      groove.snareNotation ?? '',
      groove.name,
      groove.category,
      groove.cymbalNotation,
      groove.cymbalPiece,
    )
  }

  function randomize() {
    const allGrooves: Groove[] = [
      ...$libraryStore.presets.flatMap(c => c.grooves),
      ...$libraryStore.custom,
    ]
    if (allGrooves.length === 0) return
    selectGroove(allGrooves[Math.floor(Math.random() * allGrooves.length)])
  }

  let filteredPresets = $derived(
    $libraryStore.presets.map(cat => ({
      ...cat,
      grooves: searchQuery
        ? cat.grooves.filter(g => g.name.toLowerCase().includes(searchQuery.toLowerCase()))
        : cat.grooves,
    })).filter(cat => cat.grooves.length > 0)
  )

  const totalLoaded = $derived(
    $libraryStore.presets.reduce((n, c) => n + c.grooves.length, 0) + $libraryStore.custom.length
  )
  const matchCount = $derived(
    filteredPresets.reduce((n, c) => n + c.grooves.length, 0) +
    (searchQuery
      ? $libraryStore.custom.filter(g => g.name.toLowerCase().includes(searchQuery.toLowerCase())).length
      : $libraryStore.custom.length)
  )
  const currentName = $derived($configuratorStore.pattern.name)

  const customGrooves = $derived(
    searchQuery
      ? $libraryStore.custom.filter(g => g.name.toLowerCase().includes(searchQuery.toLowerCase()))
      : $libraryStore.custom
  )
</script>

<div class="hstack" style="justify-content:space-between;margin-bottom:8px;gap:10px;">
  <span class="lbl-row">{totalLoaded} PATTERNS LOADED</span>
  <button class="btn sm" onclick={randomize}>↻ Randomize</button>
</div>

<div class="crt">
  <div class="crt-inner">
    <input
      class="lib-search"
      bind:value={searchQuery}
      placeholder="> SEARCH PATTERNS___"
    />

    <div style="margin-top:10px;display:grid;grid-template-columns:1fr 1fr;gap:2px 24px;max-height:240px;overflow-y:auto;">
      <div>
        {#each filteredPresets.slice(0, Math.ceil(filteredPresets.length / 2)) as cat}
          <button class="lib-cat" onclick={() => toggleCategory(cat.category)}>
            <span class="chev">{expandedCategories.has(cat.category) ? 'v' : '>'}</span>
            {cat.category}
            <span class="count">({cat.grooves.length})</span>
          </button>
          {#if expandedCategories.has(cat.category)}
            <div class="lib-items">
              {#each cat.grooves as groove}
                <button class="lib-item {groove.name === currentName ? 'selected' : ''}" onclick={() => selectGroove(groove)}>
                  &gt; {groove.name}
                </button>
              {/each}
            </div>
          {/if}
        {/each}
      </div>

      <div>
        {#each filteredPresets.slice(Math.ceil(filteredPresets.length / 2)) as cat}
          <button class="lib-cat" onclick={() => toggleCategory(cat.category)}>
            <span class="chev">{expandedCategories.has(cat.category) ? 'v' : '>'}</span>
            {cat.category}
            <span class="count">({cat.grooves.length})</span>
          </button>
          {#if expandedCategories.has(cat.category)}
            <div class="lib-items">
              {#each cat.grooves as groove}
                <button class="lib-item {groove.name === currentName ? 'selected' : ''}" onclick={() => selectGroove(groove)}>
                  &gt; {groove.name}
                </button>
              {/each}
            </div>
          {/if}
        {/each}

        {#if customGrooves.length > 0}
          <button class="lib-cat" onclick={() => toggleCategory('CUSTOM')}>
            <span class="chev">{expandedCategories.has('CUSTOM') ? 'v' : '>'}</span>
            CUSTOM
            <span class="count">({customGrooves.length})</span>
          </button>
          {#if expandedCategories.has('CUSTOM')}
            <div class="lib-items">
              {#each customGrooves as groove}
                <button class="lib-item {groove.name === currentName ? 'selected' : ''}" onclick={() => selectGroove(groove)}>
                  &gt; {groove.name}
                </button>
              {/each}
            </div>
          {/if}
        {/if}

        <div style="margin-top:18px;padding:6px 8px;border:1px dashed var(--color-crt-trim);color:var(--color-crt-off);font-size:14px;letter-spacing:.1em;">
          {#if matchCount === 0}
            &gt; NO MATCH
          {:else if searchQuery}
            &gt; {matchCount} MATCH{matchCount === 1 ? '' : 'ES'} · CLICK TO LOAD
          {:else}
            &gt; CLICK CATEGORY TO BROWSE
          {/if}
        </div>
      </div>
    </div>
  </div>
</div>
