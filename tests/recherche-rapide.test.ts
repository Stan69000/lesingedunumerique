import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { scoreEntry } from '../src/lib/command-palette.ts';

const entries = JSON.parse(readFileSync(new URL('../dist/recherche.json', import.meta.url), 'utf8'));
const catalogue = JSON.parse(readFileSync(new URL('../src/data/exploratoire.json', import.meta.url), 'utf8'));
const palette = readFileSync(new URL('../dist/index.html', import.meta.url), 'utf8');
// Même tri que la palette, qui n'affiche que les 30 premiers résultats.
const hrefs = (query: string) => entries
  .map((entry: any) => ({ entry, score: scoreEntry(entry, query) }))
  .filter((r: any) => r.score > 0)
  .sort((a: any, b: any) => b.score - a.score || a.entry.title.localeCompare(b.entry.title, 'fr'))
  .slice(0, 30)
  .map((r: any) => r.entry.href);

test('« exploratoire » mène aux trois pages de la rubrique', () => {
  assert.deepEqual(hrefs('exploratoire').slice(0, 3).sort(), ['/ressources/', '/ressources/charte/', '/ressources/proposer/']);
  assert.equal(hrefs('ressources')[0], '/ressources/');
  assert.equal(hrefs('proposer une ressource')[0], '/ressources/proposer/');
});

test('chaque fiche publiée se trouve par son titre, et le filtre suit le catalogue', () => {
  for (const r of catalogue.resources) assert.equal(hrefs(r.title)[0], `/ressources/${r.slug}/`);
  assert.equal(palette.includes('data-kind="Exploratoire"'), catalogue.resources.length > 0);
});

test('les épisodes du podcast se trouvent par leur titre', () => {
  const episodes = entries.filter((e: any) => e.type === 'Podcast');
  assert(episodes.length > 0);
  for (const e of episodes) assert(hrefs(e.title).slice(0, 3).includes(e.href), e.title);
  assert.equal(hrefs('podcast')[0], '/podcast/');
  assert(palette.includes('data-kind="Podcast"'));
});

test('« atelier » et « classe » mènent au mode atelier quand il est au menu', (t) => {
  if (!entries.some((e: any) => e.href === '/atelier/')) return t.skip('page absente du menu');
  assert.equal(hrefs('mode atelier')[0], '/atelier/');
  for (const q of ['atelier', 'classe', 'jouer en groupe']) assert(hrefs(q).slice(0, 5).includes('/atelier/'), q);
});
