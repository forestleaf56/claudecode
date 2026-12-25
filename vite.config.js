import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';
// `npm run build` -> dist/index.html : ONE self-contained file (js, css, fonts inlined).
export default defineConfig({
  base: './',
  server: { hmr: false, host: '127.0.0.1' }, // hmr off: parallel edits must not reload running captures
  plugins: [viteSingleFile()],
  build: { target: 'es2022', assetsInlineLimit: 1e8, chunkSizeWarningLimit: 1e5 },
});
