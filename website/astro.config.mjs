import sitemap from '@astrojs/sitemap';
import { defineConfig } from 'astro/config';

const site = (process.env.SITE_URL ?? '').trim() || 'https://site-url-not-set.invalid';

export default defineConfig({
  site,
  trailingSlash: 'always',
  // Keep HTML whitespace rules: the newer JSX-style default drops the space
  // between a line of text and a link on the next line.
  compressHTML: true,
  integrations: [sitemap({ filter: (page) => !new URL(page).pathname.startsWith('/get/') })],
  vite: {
    // The question bank and store artwork live in the app project one level up.
    server: { fs: { allow: ['..'] } },
  },
});
