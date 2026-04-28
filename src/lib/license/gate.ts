import { writable, derived, get } from 'svelte/store'

const LICENSE_KEY_STORAGE = 'dpda.license_key'
const TRIAL_USED_STORAGE = 'dpda.trial_exports'
const KEY_PATTERN = /^DPDA-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/i

interface LicenseState {
  key: string | null
}

function readKey(): string | null {
  try {
    return localStorage.getItem(LICENSE_KEY_STORAGE)
  } catch {
    return null
  }
}

export const licenseStore = writable<LicenseState>({ key: readKey() })

export const isRegistered = derived(licenseStore, $l => $l.key !== null && KEY_PATTERN.test($l.key))

export const licenseLast4 = derived(licenseStore, $l => $l.key ? $l.key.slice(-4).toUpperCase() : '')

export function activateLicense(key: string): { ok: boolean; error?: string } {
  const trimmed = key.trim().toUpperCase()
  if (!KEY_PATTERN.test(trimmed)) {
    return { ok: false, error: 'Format: DPDA-XXXX-XXXX-XXXX' }
  }
  try {
    localStorage.setItem(LICENSE_KEY_STORAGE, trimmed)
  } catch {}
  licenseStore.set({ key: trimmed })
  return { ok: true }
}

export function deactivateLicense(): void {
  try {
    localStorage.removeItem(LICENSE_KEY_STORAGE)
  } catch {}
  licenseStore.set({ key: null })
}

const TRIAL_EXPORT_LIMIT = 1

export function trialExportsRemaining(): number {
  if (get(isRegistered)) return Infinity
  try {
    const used = parseInt(sessionStorage.getItem(TRIAL_USED_STORAGE) ?? '0', 10) || 0
    return Math.max(0, TRIAL_EXPORT_LIMIT - used)
  } catch {
    return TRIAL_EXPORT_LIMIT
  }
}

export function consumeTrialExport(): boolean {
  if (get(isRegistered)) return true
  if (trialExportsRemaining() <= 0) return false
  try {
    const used = parseInt(sessionStorage.getItem(TRIAL_USED_STORAGE) ?? '0', 10) || 0
    sessionStorage.setItem(TRIAL_USED_STORAGE, String(used + 1))
  } catch {}
  return true
}
