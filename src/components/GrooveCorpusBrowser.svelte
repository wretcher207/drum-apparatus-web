<script lang="ts">
  import { libraryStore } from '../lib/stores/library'
  import { loadGroove, loadPhrase, configuratorStore } from '../lib/stores/configurator'
  import { loadIntoBuilder, matrixMode } from '../lib/stores/phrase'
  import type { Groove } from '../lib/types'

  const GENRE_TAGS: Record<string, string> = {
    'THALL': 'low gravity · syncopated · hostile',
    'DJENT': 'machine palm · stagger · precision',
    'DEATH METAL': 'blast · skank · rupture',
    'SLAM DEATH': 'drag · choke · collapse',
    'BLACK METAL': 'tremolo · frost · velocity',
    'GRINDCORE': 'panic · blast · short fuse',
    'METALCORE': 'bounce · stop-start · grid',
    'DOOM & SLUDGE': 'slow mass · drag · weight',
    'PROGRESSIVE METAL': 'odd meter · shifting · articulate',
    'ROCK': 'backbeat · open · groove',
    'THRASH METAL': 'speed · gallop · aggression',
    'BREAKDOWNS': 'impact · stop · weight',
    'CUSTOM': 'user · saved · custom',
    'PHRASE': 'counting blocks · saved',
  }

  // Saved phrases get their own section
  const customGrooves = $derived($libraryStore.custom.filter(g => !g.phrase))
  const savedPhrases = $derived($libraryStore.custom.filter(g => g.phrase))
  const customSections = $derived([
    { key: 'CUSTOM', label: 'CUSTOM', grooves: customGrooves },
    { key: 'PHRASE', label: 'PHRASES', grooves: savedPhrases },
  ].filter(s => s.grooves.length > 0))

  let selectedGenre = $state('')
  const currentName = $derived($configuratorStore.pattern.name)
  const currentCategory = $derived($configuratorStore.pattern.category)

  const totalPatterns = $derived(
    $libraryStore.presets.reduce((n, c) => n + c.grooves.length, 0) + $libraryStore.custom.length
  )

  function selectGenre(cat: string) {
    selectedGenre = selectedGenre === cat ? '' : cat
  }

  function selectGroove(groove: Groove) {
    if (groove.phrase) {
      loadPhrase(groove.phrase)
      loadIntoBuilder(groove.phrase)
      matrixMode.set('PHRASE')
      return
    }
    matrixMode.set('GRID')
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
    const all: Groove[] = [
      ...$libraryStore.presets.flatMap(c => c.grooves),
      ...$libraryStore.custom,
    ]
    if (all.length === 0) return
    selectGroove(all[Math.floor(Math.random() * all.length)])
  }

  // Auto-expand the active genre on load
  $effect(() => {
    if (currentCategory && selectedGenre === '') {
      selectedGenre = currentCategory
    }
  })
</script>

<div class="corpus-header">
  <div>
    <div class="corpus-title">Groove Corpus</div>
    <div class="corpus-count">{totalPatterns} PATTERNS LOADED</div>
  </div>
  <button type="button" class="btn sm" onclick={randomize} title="Load random groove" aria-label="Randomize groove">⟳</button>
</div>

<nav aria-label="Groove corpus browser">
  {#each $libraryStore.presets as cat}
    <button
      type="button"
      class="corpus-genre-item {selectedGenre === cat.category ? 'active' : ''}"
      onclick={() => selectGenre(cat.category)}
      aria-expanded={selectedGenre === cat.category}
      aria-label="{cat.category}, {cat.grooves.length} grooves"
    >
      <div class="corpus-genre-name">
        <span>{cat.category}</span>
        <span class="corpus-genre-count">{String(cat.grooves.length).padStart(2, '0')}</span>
      </div>
      {#if GENRE_TAGS[cat.category]}
        <div class="corpus-genre-tags">{GENRE_TAGS[cat.category]}</div>
      {/if}
    </button>
    {#if selectedGenre === cat.category}
      <div class="corpus-pattern-list" role="list">
        {#each cat.grooves as groove}
          <button
            type="button"
            class="corpus-pattern-item {groove.name === currentName ? 'selected' : ''}"
            onclick={() => selectGroove(groove)}
            aria-label="Load: {groove.name}"
            aria-current={groove.name === currentName ? 'true' : undefined}
          >{groove.name}</button>
        {/each}
      </div>
    {/if}
  {/each}

  {#each customSections as section}
    <button
      type="button"
      class="corpus-genre-item {selectedGenre === section.key ? 'active' : ''}"
      onclick={() => selectGenre(section.key)}
      aria-expanded={selectedGenre === section.key}
      aria-label="{section.label}, {section.grooves.length} grooves"
    >
      <div class="corpus-genre-name">
        <span>{section.label}</span>
        <span class="corpus-genre-count">{String(section.grooves.length).padStart(2, '0')}</span>
      </div>
      <div class="corpus-genre-tags">{GENRE_TAGS[section.key]}</div>
    </button>
    {#if selectedGenre === section.key}
      <div class="corpus-pattern-list" role="list">
        {#each section.grooves as groove}
          <button
            type="button"
            class="corpus-pattern-item {groove.name === currentName ? 'selected' : ''}"
            onclick={() => selectGroove(groove)}
            aria-label="Load: {groove.name}"
          >{groove.name}</button>
        {/each}
      </div>
    {/if}
  {/each}
</nav>
