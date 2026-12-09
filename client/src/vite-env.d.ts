/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** OAuth client ID for Google sign-in; unset = no sign-in. */
  readonly VITE_GOOGLE_CLIENT_ID?: string;
  /** Backend origin; unset = same origin (the dev server proxies /api to the backend). */
  readonly VITE_API_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
