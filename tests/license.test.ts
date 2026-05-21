import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { get } from 'svelte/store'
import {
  isRegistered,
  licenseLast4,
  activateLicense,
  deactivateLicense,
  trialExportsRemaining,
  consumeTrialExport,
} from '../src/lib/license/gate'

// The gate touches localStorage + fetch; the test env is plain node, so we
// stub both. A fresh storage per test keeps the trial counter isolated.
function makeStorage(): Storage {
  const m = new Map<string, string>()
  return {
    get length() { return m.size },
    getItem: (k: string) => (m.has(k) ? m.get(k)! : null),
    setItem: (k: string, v: string) => { m.set(k, String(v)) },
    removeItem: (k: string) => { m.delete(k) },
    clear: () => m.clear(),
    key: (i: number) => Array.from(m.keys())[i] ?? null,
  } as Storage
}

function mockFetchJson(payload: unknown) {
  return vi.fn().mockResolvedValue({ json: async () => payload } as Response)
}

beforeEach(() => {
  vi.stubGlobal('localStorage', makeStorage())
  vi.stubGlobal('fetch', vi.fn())
  deactivateLicense() // reset the module-scoped store between tests
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('license gate — trial', () => {
  it('is not registered by default (no free pass)', () => {
    expect(get(isRegistered)).toBe(false)
  })

  it('allows exactly the trial limit, then blocks', () => {
    expect(trialExportsRemaining()).toBe(1)
    expect(consumeTrialExport()).toBe(true)
    expect(trialExportsRemaining()).toBe(0)
    expect(consumeTrialExport()).toBe(false)
  })
})

describe('license gate — activation', () => {
  it('verifies a valid key server-side and registers', async () => {
    vi.stubGlobal('fetch', mockFetchJson({ valid: true, uses: 1 }))
    const r = await activateLicense('SOME-REAL-KEY-1234')
    expect(r.ok).toBe(true)
    expect(get(isRegistered)).toBe(true)
    expect(get(licenseLast4)).toBe('1234')
    // registered users are no longer trial-limited
    expect(trialExportsRemaining()).toBe(Infinity)
    expect(consumeTrialExport()).toBe(true)
  })

  it('rejects an invalid key without registering', async () => {
    vi.stubGlobal('fetch', mockFetchJson({ valid: false, reason: 'invalid_key' }))
    const r = await activateLicense('BADKEY-0000')
    expect(r.ok).toBe(false)
    expect(r.error).toMatch(/invalid/i)
    expect(get(isRegistered)).toBe(false)
  })

  it('surfaces a refunded / reversed purchase', async () => {
    vi.stubGlobal('fetch', mockFetchJson({ valid: false, reason: 'purchase_voided' }))
    const r = await activateLicense('VOID-KEY-9999')
    expect(r.ok).toBe(false)
    expect(r.error).toMatch(/refund|reversed/i)
    expect(get(isRegistered)).toBe(false)
  })

  it('handles an unreachable verification server', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('network')))
    const r = await activateLicense('NET-FAIL-KEY')
    expect(r.ok).toBe(false)
    expect(r.error).toMatch(/server/i)
    expect(get(isRegistered)).toBe(false)
  })

  it('does not call the server for an obviously-too-short key', async () => {
    const f = vi.fn()
    vi.stubGlobal('fetch', f)
    const r = await activateLicense('x')
    expect(r.ok).toBe(false)
    expect(f).not.toHaveBeenCalled()
  })

  it('deactivate clears registration', async () => {
    vi.stubGlobal('fetch', mockFetchJson({ valid: true }))
    await activateLicense('GOODKEY-1111')
    expect(get(isRegistered)).toBe(true)
    deactivateLicense()
    expect(get(isRegistered)).toBe(false)
    expect(get(licenseLast4)).toBe('')
  })
})
