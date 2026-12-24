import { defineConfig } from 'vite';
// Relative base so the build can be hosted from any sub-path.
export default defineConfig({
  base: './',
  server: { host: '127.0.0.1', watch: { ignored: ['**/.shots/**', '**/.cache/**'] } },
  build: { target: 'es2022', chunkSizeWarningLimit: 2500 },
});
