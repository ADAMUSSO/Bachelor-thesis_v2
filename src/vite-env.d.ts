interface Window {
  ethereum: any;
}

interface ImportMetaEnv {
  readonly VITE_SNOWBRIDGE_ENV?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
