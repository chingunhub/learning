import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';

export default defineConfig({
  root: fileURLToPath(new URL('.', import.meta.url)),
  plugins: [react()],
  build: {
    outDir: fileURLToPath(new URL('../dist/web', import.meta.url)),
    emptyOutDir: true,
    // A detached window snapshots the owner's CSS. Load one stylesheet
    // before detaching, even when an editor or mentor is opened later.
    cssCodeSplit: false,
    chunkSizeWarningLimit: 950,
  },
});
