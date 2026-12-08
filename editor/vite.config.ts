import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

export default defineConfig({
  // Track format and built-in tracks shared with the game client
  resolve: { alias: { '@shared': fileURLToPath(new URL('../shared/src', import.meta.url)) } },
  server: { port: 5174 }, // the client takes 5173
  build: { target: 'es2022' },
});
