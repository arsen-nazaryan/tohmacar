import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Served from https://arsen-nazaryan.github.io/tohmacar/
export default defineConfig({
  base: '/tohmacar/',
  plugins: [react()],
  test: {
    environment: 'node',
  },
});
