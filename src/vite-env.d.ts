/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Gumroad product checkout URL the upgrade modal links to. Set in Netlify env. */
  readonly VITE_BUY_URL?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
