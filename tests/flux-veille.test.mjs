import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { lireFluxVeille, VEILLE_BLOCKS } from '../src/lib/flux-veille.js';

const vraiFetch = globalThis.fetch;
afterEach(() => { globalThis.fetch = vraiFetch; });

const rss = (titre) => `<rss><channel><item><title>${titre}</title><link>https://exemple.fr/${titre}</link><pubDate>Mon, 28 Dec 2026 10:00:00 GMT</pubDate></item></channel></rss>`;

test('lit chaque rubrique sans identifiant ni service intermédiaire', async () => {
  const appels = [];
  globalThis.fetch = async (url, options) => { appels.push([String(url), options?.headers]); return new Response(rss('sujet')); };
  const veille = await lireFluxVeille();
  assert.deepEqual(appels, VEILLE_BLOCKS.map((b) => [b.flux, undefined]));
  assert.deepEqual(veille.sections.map((s) => [s.key, s.live, s.articles.length]), VEILLE_BLOCKS.map((b) => [b.key, true, 1]));
  assert.deepEqual(veille.errors, []);
});

test('une rubrique en panne ne bloque pas les autres', async () => {
  globalThis.fetch = async (url) => {
    if (String(url).includes('bonjourlafuite')) throw new Error('coupure');
    if (String(url).includes('alerts')) return new Response('', { status: 503 });
    return new Response(rss('sujet'));
  };
  const veille = await lireFluxVeille();
  assert.equal(veille.liveAvailable, true);
  assert.deepEqual(veille.sections.filter((s) => !s.live).map((s) => s.key), ['arnaques', 'failles']);
  assert.equal(veille.errors.length, 2);
});

test('tout en panne : la veille le signale pour passer sur le cache', async () => {
  globalThis.fetch = async () => { throw new Error('coupure'); };
  assert.equal((await lireFluxVeille()).liveAvailable, false);
});
