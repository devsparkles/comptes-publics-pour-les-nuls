import { defineConfig } from 'astro/config';

// SITE_URL vient de l'environnement (Coolify) : aucune URL en dur.
export default defineConfig({
  site: process.env.SITE_URL || 'http://localhost:4321',
  output: 'static',
  trailingSlash: 'ignore',
  build: { format: 'directory' },
});
