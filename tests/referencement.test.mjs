// Dates du sitemap, envoi IndexNow et llms.txt. Les contrôles sur dist/ se
// lancent après `npm run build`.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { entree, jour, plusRecent } from '../src/lib/sitemap-dates.mjs';
import { aSignaler, envoyer, lireSitemap } from '../scripts/indexnow.mjs';

const MAINTENANT = new Date('2026-12-31T12:00:00Z');
const S = 'https://lesingedunumerique.fr';
const dist = (f) => new URL(`../dist/${f}`, import.meta.url);
const sansBuild = !existsSync(dist('sitemap.xml')) && 'dist/ absent';

test('une date absente, illisible ou à venir ne donne pas de lastmod', () => {
  assert.equal(jour('2026-12-24T13:30:30.243Z', MAINTENANT), '2026-12-24');
  for (const d of [undefined, '', 'bientôt', '2027-01-07']) assert.equal(jour(d, MAINTENANT), undefined);
  assert.equal(plusRecent(['2026-12-01', undefined, '2027-01-07', '2026-12-28'], MAINTENANT), '2026-12-28');
  assert.equal(plusRecent([], MAINTENANT), undefined);
  assert.doesNotMatch(entree(`${S}/`, undefined), /lastmod/);
});

test('IndexNow ne signale que les pages ajoutées, retirées ou redatées', () => {
  const lire = (...l) => lireSitemap(l.map(([p, d]) => entree(S + p, d)).join('\n'));
  const avant = lire(['/', '2026-12-28'], ['/asso/'], ['/bd/a/', '2026-12-01'], ['/bd/retiree/', '2026-12-01']);
  const apres = lire(['/', '2026-12-31'], ['/asso/'], ['/bd/a/', '2026-12-01'], ['/bd/b/', '2026-12-31']);
  assert.deepEqual(aSignaler(avant, apres, MAINTENANT), [`${S}/`, `${S}/bd/b/`, `${S}/bd/retiree/`]);
  assert.deepEqual(aSignaler(apres, apres, MAINTENANT), []);
  assert.deepEqual(aSignaler(null, apres, MAINTENANT), [`${S}/`, `${S}/bd/b/`]);
});

test('IndexNow envoie la clé et son adresse, et signale un refus', async () => {
  let corps;
  const reponse = (status) => async (_url, init) => { corps = JSON.parse(init.body); return { ok: status < 300, status }; };
  assert.equal(await envoyer([`${S}/`], 'cle-de-test', reponse(202)), 202);
  assert.deepEqual(corps, { host: 'lesingedunumerique.fr', key: 'cle-de-test', keyLocation: `${S}/indexnow.txt`, urlList: [`${S}/`] });
  await assert.rejects(envoyer([`${S}/`], 'cle-de-test', reponse(403)), /403/);
});

test('la clé publiée respecte le format du protocole', () => {
  assert.match(readFileSync(new URL('../public/indexnow.txt', import.meta.url), 'utf8').trim(), /^[a-zA-Z0-9-]{8,128}$/);
});

test('le sitemap construit date ses contenus, jamais dans le futur', { skip: sansBuild }, () => {
  const pages = lireSitemap(readFileSync(dist('sitemap.xml'), 'utf8'));
  const demain = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  for (const [url, date] of pages) if (date) assert.ok(/^\d{4}-\d{2}-\d{2}$/.test(date) && date < demain, `${url} : ${date}`);
  for (const [url, date] of pages) if (/\/(blog|bd|chansons)\/./.test(url)) assert.ok(date, `sans date : ${url}`);
});

test('llms.txt ne cite que des pages du site qui existent', { skip: sansBuild }, () => {
  const liens = [...readFileSync(dist('llms.txt'), 'utf8').matchAll(/\]\((https:\/\/lesingedunumerique\.fr\/[^)]*)\)/g)];
  const absents = liens.map(([, u]) => new URL(u).pathname)
    .filter((p) => !existsSync(dist(p.endsWith('/') ? `.${p}index.html` : `.${p}`)));
  assert.ok(liens.length > 50);
  assert.deepEqual(absents, []);
});
