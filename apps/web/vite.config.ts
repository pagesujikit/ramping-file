import { defineConfig } from 'vite';

// Relative paths so the build works from any folder, e.g. GitHub Pages.
export default defineConfig({ base: './', worker: { format: 'es' } });
