import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    port: 3000,
    open: false,
    host: true,
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          'react-vendor': ['react', 'react-dom'],
          motion: ['motion'],
          gsap: ['gsap'],
          three: ['three', '@react-three/fiber', '@react-three/drei', '@react-three/postprocessing'],
          icons: ['lucide-react'],
          confetti: ['canvas-confetti'],
        },
      },
    },
  },
});
