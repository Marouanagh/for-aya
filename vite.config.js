import { defineConfig } from 'vite';
// base './' so the build works on GitHub Pages under /<repo>/
export default defineConfig({ base: './', build: { target: 'es2019', assetsInlineLimit: 8192 } });
