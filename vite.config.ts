import react from '@vitejs/plugin-react';
import path from 'path';
import { defineConfig } from 'vite';

export default defineConfig(() => {
  return {
    base: './',
    plugins: [react()],
    css: {
      modules: {
        localsConvention: 'camelCase' as const,
      },
    },
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
        '@renderer': path.resolve(__dirname, 'renderer'),
        '@shared': path.resolve(__dirname, 'shared'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      hmr: process.env.DISABLE_HMR !== 'true',
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
