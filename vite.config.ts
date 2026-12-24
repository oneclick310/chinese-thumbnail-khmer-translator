import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// Relative base './' ensures the PWA works both at root URLs and GitHub Pages subpaths
export default defineConfig({
  base: './',
  plugins: [react()],
});
