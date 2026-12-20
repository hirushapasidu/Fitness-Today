import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// Change this to your real address once deployed (e.g. https://fitnesstodayonline.com)
export default defineConfig({
  site: 'https://fitness-today.hirushapasidu308.workers.dev',
  integrations: [sitemap()],
  build: { format: 'file' },
  trailingSlash: 'never',
});
