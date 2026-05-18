<script lang="ts">
  import TopCommandBar from './components/TopCommandBar.svelte'
  import GrooveCorpusBrowser from './components/GrooveCorpusBrowser.svelte'
  import GrooveMatrix from './components/GrooveMatrix.svelte'
  import TransportBay from './components/TransportBay.svelte'
  import MutationConsole from './components/MutationConsole.svelte'
  import SimpleView from './components/SimpleView.svelte'
  import UpgradeModal from './components/UpgradeModal.svelte'
  import { viewModeStore } from './lib/stores/view'

  let upgradeOpen = $state(false)
</script>

{#if $viewModeStore === 'simple'}
  <SimpleView onUpgradeRequest={() => upgradeOpen = true} />
{:else}
  <div class="app-shell">
    <TopCommandBar onUpgradeRequest={() => upgradeOpen = true} />
    <div class="main-area">
      <aside class="corpus-panel">
        <GrooveCorpusBrowser />
      </aside>
      <main class="matrix-panel">
        <GrooveMatrix />
      </main>
      <aside class="transport-panel">
        <TransportBay onUpgradeRequest={() => upgradeOpen = true} />
      </aside>
    </div>
    <MutationConsole />
  </div>
{/if}
<UpgradeModal open={upgradeOpen} onClose={() => upgradeOpen = false} />
