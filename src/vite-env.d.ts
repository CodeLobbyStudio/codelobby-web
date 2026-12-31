/// <reference types="vite/client" />

/** The home page's frame (its classes) and its parts, as HTML (scripts/homeAhead.ts). */
declare module 'virtual:home-ahead' {
  const parts: [frame: string, ...parts: string[]];
  export default parts;
}

interface ImportMetaEnv {
  readonly VITE_API_BASE_URL?: string;
  /** Sign-in providers the page offers, e.g. "google,github"; the backend needs their keys. */
  readonly VITE_SIGN_IN_PROVIDERS?: string;
  /** The company the server stands at, as the documents name it. */
  readonly VITE_HOSTING?: string;
}
