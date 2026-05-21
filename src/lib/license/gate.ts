import { writable, derived, get } from 'svelte/store'

// Honest freemium gate: a free trial (export-limited) plus a paid unlock
// backed by REAL key verification against Gumroad via a Netlify function.
// Nothing here grants access on its own; isRegistered only becomes true
// after a key is verified server-side.

const KEY_STORAGE = 'dpda.license_key'
const VERIFIED_STORAGE = 'dpda.license_verified'
const TRIAL_STORAGE = 'dpda.trial_exports'
const VERIFY_ENDPOINT = '/.netlify/functions/verify-license'

// Free exports before a license is required. Bump this if you want a more
// generous trial — it is the only knob for trial size.
const TRIAL_EXPORT_LIMIT = 1

interface LicenseState {
  key: string | null
  verified: boolean
}

function lsGet(k: string): string | null {
  try { return localStorage.getItem(k) } catch { return null }
}
function lsSet(k: string, v: string): void {
  try { localStorage.setItem(k, v) } catch {}
}
function lsRemove(k: string): void {
  try { localStorage.removeItem(k) } catch {}
}

// Persisted verified state survives reloads so the tool keeps working
// offline after the one-time activation network call.
function hydrate(): LicenseState {
  const key = lsGet(KEY_STORAGE)
  const verified = lsGet(VERIFIED_STORAGE) === '1' && !!key
  return { key, verified }
}

export const licenseStore = writable<LicenseState>(hydrate())

export const isRegistered = derived(licenseStore, $l => $l.verified)

export const licenseLast4 = derived(licenseStore, $l =>
  $l.key ? $l.key.slice(-4).toUpperCase() : '',
)

export async function activateLicense(key: string): Promise<{ ok: boolean; error?: string }> {
  const trimmed = key.trim()
  if (trimmed.length < 6) {
    return { ok: false, error: 'Enter your full license key.' }
  }

  let res: Response
  try {
    res = await fetch(VERIFY_ENDPOINT, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ license_key: trimmed }),
    })
  } catch {
    return { ok: false, error: 'Could not reach the verification server.' }
  }

  let data: { valid?: boolean; reason?: string }
  try {
    data = await res.json()
  } catch {
    data = {}
  }

  if (!data.valid) {
    switch (data.reason) {
      case 'server_not_configured':
        return { ok: false, error: 'Licensing is not configured yet.' }
      case 'purchase_voided':
        return { ok: false, error: 'This purchase was refunded or reversed.' }
      case 'verify_unreachable':
      case 'verify_bad_response':
        return { ok: false, error: 'Verification service is unavailable. Try again.' }
      default:
        return { ok: false, error: 'Invalid license key.' }
    }
  }

  lsSet(KEY_STORAGE, trimmed)
  lsSet(VERIFIED_STORAGE, '1')
  licenseStore.set({ key: trimmed, verified: true })
  return { ok: true }
}

export function deactivateLicense(): void {
  lsRemove(KEY_STORAGE)
  lsRemove(VERIFIED_STORAGE)
  licenseStore.set({ key: null, verified: false })
}

export function trialExportsRemaining(): number {
  if (get(isRegistered)) return Infinity
  const used = parseInt(lsGet(TRIAL_STORAGE) ?? '0', 10) || 0
  return Math.max(0, TRIAL_EXPORT_LIMIT - used)
}

export function consumeTrialExport(): boolean {
  if (get(isRegistered)) return true
  if (trialExportsRemaining() <= 0) return false
  const used = parseInt(lsGet(TRIAL_STORAGE) ?? '0', 10) || 0
  lsSet(TRIAL_STORAGE, String(used + 1))
  return true
}
