import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

const dir = (path: string) => fileURLToPath(new URL(path, import.meta.url));

export default defineConfig({
  resolve: {
    alias: {
      // Track format and built-in tracks shared with the game client
      '@shared': dir('../shared/src'),
      // The game itself: the editor renders tracks and test-drives them with the game's own code
      '@game': dir('../client/src'),
    },
    // The game's files sit outside this folder: make them use the editor's single copy of these
    dedupe: ['three', 'cannon-es'],
  },
  server: {
    port: 5174, // the client takes 5173
    proxy: { '/api': 'http://localhost:5080' }, // backend (dotnet run in backend/src/Ball.Api)
  },
  build: {
    target: 'es2022',
    rollupOptions: { input: { editor: dir('index.html'), play: dir('play.html') } },
    chunkSizeWarningLimit: 900,
  },
});
