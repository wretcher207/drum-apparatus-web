<script lang="ts">
  import { activateLicense } from '../lib/license/gate'

  let { open = false, onClose }: { open: boolean; onClose: () => void } = $props()

  let keyInput = $state('')
  let error = $state('')
  let success = $state(false)

  function submit() {
    error = ''
    const result = activateLicense(keyInput)
    if (result.ok) {
      success = true
      setTimeout(() => { success = false; onClose() }, 900)
    } else {
      error = result.error ?? 'Invalid key.'
    }
  }
  function onKey(e: KeyboardEvent) {
    if (e.key === 'Escape') onClose()
    if (e.key === 'Enter') submit()
  }
</script>

{#if open}
  <div
    role="dialog"
    aria-modal="true"
    aria-label="Upgrade"
    class="hstack"
    style="position:fixed;inset:0;z-index:10000;justify-content:center;align-items:center;padding:24px;background:rgba(8,7,8,.78);backdrop-filter:blur(2px);"
    onkeydown={onKey}
    tabindex="-1"
  >
    <div class="panel" style="max-width:440px;width:100%;margin:0;">
      <div class="panel-header">
        <div class="panel-title">UNLOCK <span class="thin">· LICENSE</span></div>
        <button type="button" class="btn sm" onclick={onClose} aria-label="Close">✕ ESC</button>
      </div>

      <div class="vstack" style="gap:14px;padding:6px 4px;">
        <div class="vstack" style="gap:4px;">
          <span class="brand-title" style="font-size:28px;">$39 · ONE-TIME</span>
          <p style="color:var(--color-text-muted);font-size:13px;line-height:1.5;font-family:'Inter',sans-serif;">
            Unlimited exports. Unlimited sessions. No subscription, no account.
            Buy once, own it. Free updates while we're shipping them.
          </p>
        </div>

        <a
          href="https://deadpixeldesign.lemonsqueezy.com/buy/REPLACE-ME"
          target="_blank"
          rel="noopener"
          class="btn primary"
          style="text-decoration:none;justify-content:center;"
        >
          BUY · GET LICENSE KEY
        </a>

        <div class="vstack" style="gap:8px;padding-top:12px;border-top:1px solid #0a0a0a;box-shadow:inset 0 1px 0 rgba(255,245,220,.05);">
          <span class="lbl-row">Already have a key?</span>
          <input
            type="text"
            bind:value={keyInput}
            placeholder="DPDA-XXXX-XXXX-XXXX"
            spellcheck="false"
            autocomplete="off"
            style="background:#050f05;color:var(--color-crt-on);border:1px solid var(--color-crt-trim);font-family:'VT323',monospace;font-size:16px;padding:6px 10px;text-shadow:0 0 3px var(--color-crt-on);text-transform:uppercase;letter-spacing:.08em;"
          />
          {#if error}
            <span style="color:var(--color-warn);font-size:11px;font-family:'Barlow Condensed',sans-serif;letter-spacing:.12em;text-transform:uppercase;">{error}</span>
          {/if}
          {#if success}
            <span class="lbl-row" style="color:var(--color-crt-bright);">Activated. Welcome aboard.</span>
          {/if}
          <button type="button" class="btn sm" onclick={submit} disabled={!keyInput.trim()}>Activate</button>
        </div>
      </div>
    </div>
  </div>
{/if}
