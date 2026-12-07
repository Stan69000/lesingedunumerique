// @ts-check
import { defineConfig } from 'astro/config';

import { copyFile, rm } from 'node:fs/promises';
import tailwindcss from '@tailwindcss/vite';

// https://astro.build/config
export default defineConfig({
  site: 'https://lesingedunumerique.fr',
  redirects: {
    '/projets': '/asso/',
  },
  integrations: [{
    name: 'calendrier-navigation',
    hooks: {
      'astro:build:done': async ({ dir }) => {
        await copyFile(new URL('avent-wrapper/index.html', dir), new URL('calendrier-avent-octet/index.html', dir));
        await rm(new URL('avent-wrapper/', dir), { recursive: true, force: true });
      },
    },
  }],
  vite: {
    plugins: [tailwindcss()]
  }
});
