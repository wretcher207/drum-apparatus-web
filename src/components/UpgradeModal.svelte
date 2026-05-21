<script lang="ts">
  import { activateLicense } from '../lib/license/gate'

  let { open = false, onClose }: { open: boolean; onClose: () => void } = $props()

  const buyUrl = import.meta.env.VITE_BUY_URL ?? ''

  let keyInput = $state('')
  let error = $state('')
  let success = $state(false)
  let submitting = $state(false)

  async function submit() {
    if (submitting) return
    error = ''
    submitting = true
    try {
      const result = await activateLicense(keyInput)
      if (result.ok) {
        success = true
        setTimeout(() => { success = false; onClose() }, 900)
      } else {
        error = result.error ?? 'Invalid key.'
      }
    } finally {
      submitting = false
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
    style="position:fixed;inset:0;z-index:10000;display:flex;justify-content:center;align-items:center;padding:24px;background:rgba(0,0,0,0.85);"
    onkeydown={onKey}
    tabindex="-1"
  >
    <div style="max-width:420px;width:100%;background:var(--panel);border:1px solid var(--border);border-radius:var(--radius-lg);overflow:hidden;padding:0;">

      <div style="display:flex;align-items:center;justify-content:space-between;padding:14px 18px;border-bottom:1px solid var(--hairline);">
        <div style="font-family:var(--font-sans);font-size:12px;font-weight:600;letter-spacing:0.12em;text-transform:uppercase;color:var(--ash);">
          UNLOCK · LICENSE
        </div>
        <button type="button" class="btn sm" onclick={onClose} aria-label="Close">✕ ESC</button>
      </div>

      <div style="padding:20px 18px;display:flex;flex-direction:column;gap:14px;">
        <div>
          <div style="font-family:var(--font-sans);font-size:26px;font-weight:700;color:var(--bone);line-height:1.1;">$29 · ONE-TIME</div>
          <p style="color:var(--ash);font-size:13px;line-height:1.55;font-family:var(--font-sans);margin:8px 0 0;">
            Unlimited exports. Unlimited sessions. No subscription, no account.
            Buy once, own it. Free updates while we are shipping them.
          </p>
        </div>

        {#if buyUrl}
          <a
            href={buyUrl}
            target="_blank"
            rel="noopener"
            class="print-btn"
            style="text-decoration:none;text-align:center;"
          >
            BUY · GET LICENSE KEY
          </a>
        {:else}
          <div
            class="print-btn"
            style="text-align:center;opacity:0.5;cursor:not-allowed;"
            aria-disabled="true"
            title="Set VITE_BUY_URL to enable the buy link"
          >
            BUY LINK NOT CONFIGURED
          </div>
        {/if}

        <div style="padding-top:14px;border-top:1px solid var(--hairline);display:flex;flex-direction:column;gap:8px;">
          <span class="lbl-row">Already have a key?</span>
          <input
            type="text"
            bind:value={keyInput}
            placeholder="DPDA-XXXX-XXXX-XXXX"
            spellcheck="false"
            autocomplete="off"
            class="overlay-input"
            style="font-family:var(--font-mono);font-size:14px;text-transform:uppercase;letter-spacing:0.06em;"
          />
          {#if error}
            <span style="color:var(--danger);font-size:11px;font-family:var(--font-sans);letter-spacing:0.12em;text-transform:uppercase;">{error}</span>
          {/if}
          {#if success}
            <span style="color:var(--slime-soft);font-family:var(--font-sans);font-size:11px;letter-spacing:0.14em;text-transform:uppercase;">Activated. Welcome aboard.</span>
          {/if}
          <button type="button" class="btn sm primary" onclick={submit} disabled={!keyInput.trim() || submitting}>{submitting ? 'Verifying…' : 'Activate'}</button>
        </div>
      </div>

    </div>
  </div>
{/if}
