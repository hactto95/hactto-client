import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    chunkSizeWarningLimit: 1000,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('/src/data/quizThemes/')) {
            return 'quiz-themes';
          }
          if (id.includes('/node_modules/three/')) {
            return 'vendor-three';
          }
          if (
            id.includes('/node_modules/recharts/') ||
            id.includes('/node_modules/d3-')
          ) {
            return 'vendor-recharts';
          }
        },
      },
    },
  },
});
