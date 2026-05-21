// Netlify Function: verify a Gumroad license key server-side.
//
// Why server-side: Gumroad's verify endpoint should be called with the
// product id kept off the client, and calling it from the function avoids
// browser CORS. The hosted app POSTs { license_key } here; we answer
// { valid, reason }.
//
// Required env var (set in Netlify dashboard, NOT in the repo):
//   GUMROAD_PRODUCT_ID  - the Gumroad product's id (Product > ... > "product_id")
//
// The Gumroad product must have "Generate a unique license key per sale"
// enabled. The verify endpoint itself needs no seller access token.

const GUMROAD_VERIFY_URL = 'https://api.gumroad.com/v2/licenses/verify'

function json(statusCode, body) {
  return {
    statusCode,
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  }
}

export async function handler(event) {
  if (event.httpMethod !== 'POST') {
    return json(405, { valid: false, reason: 'method_not_allowed' })
  }

  const productId = process.env.GUMROAD_PRODUCT_ID
  if (!productId) {
    // Misconfiguration is a server error, not an invalid key.
    return json(500, { valid: false, reason: 'server_not_configured' })
  }

  let licenseKey
  try {
    licenseKey = JSON.parse(event.body || '{}').license_key
  } catch {
    return json(400, { valid: false, reason: 'bad_request' })
  }
  if (!licenseKey || typeof licenseKey !== 'string') {
    return json(400, { valid: false, reason: 'missing_key' })
  }

  let res
  try {
    const form = new URLSearchParams({
      product_id: productId,
      license_key: licenseKey.trim(),
      // We verify on activation only; do not inflate the usage counter.
      increment_uses_count: 'false',
    })
    res = await fetch(GUMROAD_VERIFY_URL, {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: form,
    })
  } catch {
    return json(502, { valid: false, reason: 'verify_unreachable' })
  }

  // Gumroad returns 404 + { success:false } for an unknown/invalid key.
  let data = {}
  try {
    data = await res.json()
  } catch {
    return json(502, { valid: false, reason: 'verify_bad_response' })
  }

  if (!data.success) {
    return json(200, { valid: false, reason: 'invalid_key' })
  }

  // Reject refunded / charged-back / disputed purchases.
  const p = data.purchase || {}
  if (p.refunded || p.chargebacked || p.disputed) {
    return json(200, { valid: false, reason: 'purchase_voided' })
  }

  return json(200, { valid: true, uses: data.uses ?? null })
}
