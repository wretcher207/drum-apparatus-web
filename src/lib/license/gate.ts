import { readable } from 'svelte/store'

// No in-app license gate. The product is sold as a paid download on Gumroad;
// buying it IS the entitlement, so the app is always unlocked. There is
// nothing to configure: no license keys, no env vars, no backend.
//
// These exports are kept (always-unlocked) so the components that import them
// keep working without edits; all trial/upgrade UI is guarded by
// `{#if !$isRegistered}` and therefore never renders.

export const isRegistered = readable(true)

export function trialExportsRemaining(): number {
  return Infinity
}

export function consumeTrialExport(): boolean {
  return true
}
