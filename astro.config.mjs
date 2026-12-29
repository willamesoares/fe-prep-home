import { defineConfig } from 'astro/config';
import preact from '@astrojs/preact';

export default defineConfig({
  site: 'https://d1cyoju2ynp03o.cloudfront.net',
  integrations: [preact()],
  markdown: {
    shikiConfig: {
      themes: { light: 'github-light-default', dark: 'github-dark-default' },
      wrap: true,
    },
  },
  vite: {
    build: { cssMinify: true },
  },
});
