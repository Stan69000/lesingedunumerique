import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
test('Toutes les variantes du site éditorial utilisent le footer partagé', () => {
 for (const path of ['src/layouts/SiteLayout.astro','src/pages/index.astro','src/pages/blog/index.astro','src/pages/blog/[article]/index.astro']) {
   const source = read(path);
   assert.match(source, /import SiteFooter from/);
   assert.equal((source.match(/<SiteFooter\s*\/>/g) || []).length, 1, path);
   assert.doesNotMatch(source, /Numéro d’association : W692012226/);
   assert.doesNotMatch(source, /const serviceStatusDot/);
 }
 const footer = read('src/components/SiteFooter.astro');
 assert.match(footer, /<FooterProjects\s*\/>/);
 assert.match(footer, /journal-officiel\.gouv\.fr\/pages\/associations-detail-annonce/);
 assert.match(footer, /Numéro d’association : W692012226/);
 assert.match(footer, /contact-health\.php/);
});
test('La présence externe utilise exclusivement le registre synchronisé', () => {
 const footer = read('src/components/FooterProjects.astro');
 assert.match(footer, /external-presence\.json/);
 assert.match(footer, /externalPresence\.length > 0/);
 assert.match(footer, /href=\{item.url\}/);
});
