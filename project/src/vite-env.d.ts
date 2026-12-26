/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_URL: string;
  readonly VITE_PORTFOLIO_HANDLE: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
