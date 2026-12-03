<script lang="ts">
  import { PHRASE_PRESETS, phraseToShortForm } from '../../lib/phrase'
  import { phraseStore, loadIntoBuilder } from '../../lib/stores/phrase'
</script>

<div class="pb-presets" role="group" aria-label="Phrase presets">
  <span class="lbl-row">PRESETS</span>
  {#each PHRASE_PRESETS as preset}
    {@const text = phraseToShortForm(preset)}
    <button
      type="button"
      class="edit-mode-btn pb-preset {$phraseStore.text === text ? 'on' : ''}"
      onclick={() => loadIntoBuilder(preset)}
    >{text}</button>
  {/each}
</div>
