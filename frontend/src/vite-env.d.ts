/// <reference types="vite/client" />

/** Types for our own VITE_* environment variables (Step 59). */
interface ImportMetaEnv {
  readonly VITE_API_URL: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
