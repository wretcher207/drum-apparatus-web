<script lang="ts">
  import TopCommandBar from './components/TopCommandBar.svelte'
  import GrooveCorpusBrowser from './components/GrooveCorpusBrowser.svelte'
  import GrooveMatrix from './components/GrooveMatrix.svelte'
  import TransportBay from './components/TransportBay.svelte'
  import MutationConsole from './components/MutationConsole.svelte'
  import SimpleView from './components/SimpleView.svelte'
  import { viewModeStore } from './lib/stores/view'

  // No license gate: the app is always unlocked. The upgrade callback is a
  // no-op kept only to satisfy child props; its UI never renders.
  const noop = () => {}
</script>

{#if $viewModeStore === 'simple'}
  <SimpleView onUpgradeRequest={noop} />
{:else}
  <div class="app-shell">
    <TopCommandBar onUpgradeRequest={noop} />
    <div class="main-area">
      <aside class="corpus-panel">
        <GrooveCorpusBrowser />
      </aside>
      <main class="matrix-panel">
        <GrooveMatrix />
      </main>
      <aside class="transport-panel">
        <TransportBay onUpgradeRequest={noop} />
      </aside>
    </div>
    <MutationConsole />
  </div>
{/if}
