// @ts-check
import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  site: process.env.MONIKA_PRODUCTION === 'true' ? 'https://monika-stitch.de' : 'https://klauszellner1987.github.io',
  base: process.env.MONIKA_PRODUCTION === 'true' ? '/' : '/monika-stitch',
  vite: {
    plugins: [tailwindcss()]
  }
});
