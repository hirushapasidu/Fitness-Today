import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// Change this to your real address once deployed (e.g. https://fitnesstodayonline.com)
export default defineConfig({
  site: 'https://fitness-today.hirushapasidu308.workers.dev',
  integrations: [sitemap()],
  // 'file' keeps Blogger-style URLs exactly: /2026/12/post-name.html
  build: { format: 'file' },
  trailingSlash: 'never',
});
