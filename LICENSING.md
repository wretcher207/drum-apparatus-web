# Licensing — hosted freemium (Gumroad)

The hosted web app is freemium: anyone can use it and export a small number
of times for free, then must enter a paid Gumroad license key to unlock
unlimited exports. Keys are verified **server-side against Gumroad** — there
is no fake gate and no client-only "valid format" check.

## How it works

1. A visitor gets `TRIAL_EXPORT_LIMIT` free exports (currently **1**), tracked
   in `localStorage`. Knob: `TRIAL_EXPORT_LIMIT` in `src/lib/license/gate.ts`.
2. When the trial is used up, the upgrade modal offers a **Buy** link and a
   **license key** field.
3. Activation POSTs the key to the Netlify function
   `netlify/functions/verify-license.mjs`, which calls Gumroad's
   `licenses/verify` API with the product id (kept server-side) and rejects
   refunded / charged-back / disputed purchases.
4. On success the verified flag is stored in `localStorage`, so the tool keeps
   working **offline** after the one-time activation call. `isRegistered`
   flips to true and exports become unlimited.

## What you must configure (one-time)

### 1. Gumroad
- On the product, enable **"Generate a unique license key per sale."**
- Note the product's **`product_id`** (Gumroad product settings / API).
- Copy the product's **checkout URL** (e.g. `https://yourname.gumroad.com/l/slug`).

### 2. Netlify (production)
Set two environment variables in **Site settings → Environment variables**:

| Variable | Scope | Value |
|---|---|---|
| `GUMROAD_PRODUCT_ID` | server-side only | the Gumroad `product_id` |
| `VITE_BUY_URL` | build-time, public | the Gumroad checkout URL |

Then redeploy (so `VITE_BUY_URL` is baked into the build).

### 3. Local dev
- `cp .env.example .env` and set `VITE_BUY_URL`.
- To exercise real activation locally, run with the Netlify CLI so the
  function runs: `GUMROAD_PRODUCT_ID=... netlify dev`. Plain `vite` serves the
  UI but the verify endpoint won't exist, so activation returns
  "Could not reach the verification server."

## Notes
- `GUMROAD_PRODUCT_ID` is **not** a `VITE_` variable and is never sent to the
  browser. Only the function reads it.
- The verify endpoint needs no Gumroad access token — `licenses/verify` is
  callable with just `product_id` + `license_key`.
- Trial state and verified state live in `localStorage`; clearing site data
  resets the trial. That is the inherent limit of any client-side gate. The
  paid unlock is real because the key itself is verified against Gumroad.
