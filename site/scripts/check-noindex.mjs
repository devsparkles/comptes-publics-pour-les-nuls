// Vérifie que le build respecte SITE_ENV : noindex en preview, absent en production.
import { readFileSync } from 'node:fs';

const isProd = process.env.SITE_ENV === 'production';
const html = readFileSync('dist/index.html', 'utf8');
const robots = readFileSync('dist/robots.txt', 'utf8');
const hasNoindex = html.includes('noindex');
const blocksAll = robots.includes('Disallow: /');

if (isProd === hasNoindex || isProd === blocksAll) {
  console.error(`Échec : SITE_ENV=${process.env.SITE_ENV ?? '(vide)'}, noindex=${hasNoindex}, robots Disallow=${blocksAll}`);
  process.exit(1);
}
console.log(`OK : SITE_ENV=${isProd ? 'production' : 'preview'}, indexation ${isProd ? 'autorisée' : 'bloquée'}`);
