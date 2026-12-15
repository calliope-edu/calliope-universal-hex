import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';

export default defineConfig({
  // Relative asset paths so the build works under a GitHub Pages project path.
  base: './',
  plugins: [svelte()],
  // calliope-ui ships unbuilt Svelte/TS source that this build compiles.
  optimizeDeps: { exclude: ['@calliope-edu/ui'] },
  resolve: { dedupe: ['svelte'] },
  // The library source lives one level up (../src).
  server: { fs: { allow: ['..'] } },
  build: { target: 'es2022' },
});
