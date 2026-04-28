<script lang="ts">
  import Header from './components/Header.svelte'
  import GrooveLibrary from './components/GrooveLibrary.svelte'
  import GridEditor from './components/GridEditor.svelte'
  import Configurator from './components/Configurator.svelte'
  import SessionQueue from './components/SessionQueue.svelte'
  import ExportBar from './components/ExportBar.svelte'
  import ChassisFrame from './components/chassis/ChassisFrame.svelte'
  import Panel from './components/chassis/Panel.svelte'
  import Transport from './components/Transport.svelte'
  import UpgradeModal from './components/UpgradeModal.svelte'
  import SimpleView from './components/SimpleView.svelte'
  import { viewModeStore } from './lib/stores/view'

  let upgradeOpen = $state(false)
</script>

<ChassisFrame>
  <Header />

  {#if $viewModeStore === 'simple'}
    <SimpleView onUpgradeRequest={() => upgradeOpen = true} />
  {:else}
    <div style="display:grid;grid-template-columns:1fr 520px;background:#0a0a0a;position:relative;">
      <div style="padding:14px 18px 14px 14px;background:linear-gradient(180deg,#2a2a2a 0%,#222 100%);position:relative;">
        <Panel title="Groove Library" subtitle="DRUM PATTERN ARCHIVE" led="active" statusLabel="ACTIVE" screwVariants={[1,2,3,4]}>
          <GrooveLibrary />
        </Panel>

        <Panel title="Grid Editor" led="idle" screwVariants={[2,3,1,4]}>
          {#snippet headerRight()}
            <Transport />
          {/snippet}
          <GridEditor />
        </Panel>
      </div>

      <div style="padding:14px 14px 14px 18px;background:linear-gradient(180deg,#2a2a2a 0%,#222 100%);position:relative;">
        <Panel title="Configurator" led="active" statusLabel="ARMED" screwVariants={[3,4,2,1]}>
          <Configurator />
        </Panel>

        <Panel title="Session Queue" led="idle" screwVariants={[1,4,2,3]}>
          <SessionQueue />
        </Panel>
      </div>

      <div style="position:absolute;top:0;bottom:0;left:calc(100% - 520px - 8px);width:16px;background:linear-gradient(90deg,#060606 0%,#1a1a1a 50%,#060606 100%);box-shadow:inset 2px 0 4px rgba(0,0,0,.8),inset -2px 0 4px rgba(0,0,0,.8);z-index:1;pointer-events:none;"></div>
    </div>
  {/if}

  <ExportBar onUpgradeRequest={() => upgradeOpen = true} />
</ChassisFrame>

<UpgradeModal open={upgradeOpen} onClose={() => upgradeOpen = false} />
