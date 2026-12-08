import { defineConfig } from 'vite';

export default defineConfig({
  build: {
    target: 'es2022',
    // Libraries in their own chunks: they rarely change, so browsers keep them cached between game updates
    rollupOptions: {
      output: {
        manualChunks: { three: ['three'], physics: ['cannon-es'] },
      },
    },
    chunkSizeWarningLimit: 700, // three.js core is ~500 kB minified; expected
  },
});
