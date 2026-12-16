// @ts-check
import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';

// https://astro.build/config
export default defineConfig({
  site: 'https://sandiego-ai.com',
  // Emits /fix.html, which Cloudflare Pages serves at /fix with no redirect.
  build: { format: 'file' },
  trailingSlash: 'never',
  // HTML-aware whitespace handling, so spaces between inline elements survive.
  compressHTML: true,
  vite: {
    plugins: [tailwindcss()],
  },
});
