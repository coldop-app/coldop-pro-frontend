interface ImportMetaEnv {
  readonly VITE_API_URL: string
  readonly VITE_ENABLE_DEVTOOLS: 'true' | 'false'
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
