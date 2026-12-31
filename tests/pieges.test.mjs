import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { chercher, enTexte, extrait, normaliser, rassembler, themeDe } from '../src/lib/pieges.mjs';

const lire = (chemin) => readFileSync(new URL(`../${chemin}`, import.meta.url), 'utf8');
const regles = JSON.parse(lire('src/data/pieges.json'));
const editions = readdirSync(new URL('../src/content/briefs/', import.meta.url)).filter((f) => f.endsWith('.md')).map((f) => {
  const tete = lire(`src/content/briefs/${f}`).split(/^---$/m)[1];
  return {
    id: f.replace('.md', ''),
    date: new Date(tete.match(/^pubDate:\s*['"]?([\d-]+)/m)[1]),
    demo: /^demo:\s*true/m.test(tete),
    scams: [...tete.matchAll(/- id: (\S+)\s+name: (.+)/g)].map(([, id, name]) => ({ id, name: name.replace(/^(['"])(.*)\1$/, '$2') })),
  };
});
const pieges = rassembler(editions, regles).map((p) => ({ ...p, cle: normaliser(`${p.nom} ${p.mots}`), texte: normaliser(p.texte) }));
const noms = (recherche, theme) => chercher(pieges, recherche, theme).map((i) => pieges[i].id);

test('chaque arnaque parue apparaît une seule fois, avec un thème', () => {
  const ids = pieges.map((p) => p.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const { scams } of editions) for (const { id } of scams) assert.ok(ids.includes(regles.memePiege[id] ?? id), id);
  const sansTheme = pieges.filter((p) => !p.theme && p.id !== 'message-personnalise').map((p) => p.id);
  assert.deepEqual(sansTheme, []);
});

test('les réglages ne visent que des arnaques parues', () => {
  const connus = new Set(editions.flatMap((e) => e.scams.map((s) => s.id)));
  for (const id of [...Object.keys(regles.memePiege), ...Object.values(regles.memePiege), ...Object.keys(regles.noms), ...Object.keys(regles.liens), ...Object.keys(regles.motsEnPlus)]) assert.ok(connus.has(id), id);
});

test('une arnaque revue garde toutes ses parutions, la plus récente en tête', () => {
  const opposition = pieges.find((p) => p.id === 'faux-numero-opposition');
  assert.deepEqual(opposition.parutions.map((p) => p.href), [
    '/veille/briefs/2026-11-08-arnaques/#faux-numero-opposition', '/veille/briefs/2026-10-18-arnaques/#faux-numero-opposition',
  ]);
});

test('un exemple ne passe jamais devant un vrai numéro', () => {
  const [p] = rassembler([
    { id: 'demo', date: new Date('2027-01-01'), demo: true, scams: [{ id: 'x', name: 'Démo' }] },
    { id: 'vrai', date: new Date('2026-01-01'), demo: false, scams: [{ id: 'x', name: 'Vrai' }] },
  ], { memePiege: {}, noms: {}, themes: [], motsEnPlus: {} });
  assert.equal(p.nom, 'Vrai');
  assert.equal(p.parutions.length, 1);
});

test('une arnaque inconnue des réglages apparaît quand même', () => {
  const [p] = rassembler([{ id: 'n', date: new Date(), demo: false, scams: [{ id: 'tout-nouveau', name: "L'inédit" }] }], regles);
  assert.equal(p.nom, 'L’inédit');
  assert.equal(p.theme, '');
});

test('la recherche accepte accents, pluriels et mots de tous les jours', () => {
  assert.ok(noms('impôts').includes('hameconnage-impots'));
  assert.ok(noms('IMPOT').includes('hameconnage-impots'));
  assert.ok(noms('j’ai reçu un faux colis').includes('faux-frais-livraison'));
  assert.ok(noms('banques').includes('faux-numero-opposition'));
  assert.ok(noms('leboncoin').includes('faux-acheteur-lien-paiement'));
  assert.deepEqual(noms('un faux message d’amende'), ['fausse-amende-antai']);
  assert.deepEqual(noms('zzzz'), []);
  assert.equal(noms('').length, pieges.length);
});

test('le thème restreint la recherche', () => {
  for (const { nom } of regles.themes) for (const i of chercher(pieges, '', nom)) assert.equal(pieges[i].theme, nom);
  assert.deepEqual(noms('colis', 'Administration'), []);
});

test('le texte du numéro ne sert que si le nom ne donne rien', () => {
  const p = [{ cle: 'colis', texte: 'parking', theme: '' }, { cle: 'parking', texte: '', theme: '' }];
  assert.deepEqual(chercher(p, 'parking'), [1]);
  assert.deepEqual(chercher([p[0]], 'parking'), [0]);
});

test('les extraits s’arrêtent à une fin de phrase et sans balise', () => {
  assert.equal(extrait('Un <strong>mot</strong>. Une suite.'), 'Un mot.');
  assert.equal(extrait('Court. Une suite plus longue. Fin.', 20), 'Court. Une suite plus longue.');
  assert.equal(enTexte('L&#39;ami &amp; moi'), 'L’ami & moi');
  assert.ok(!enTexte('<<b>script>alert(1)<script').includes('<'));
  assert.equal(themeDe('faux-colis', regles.themes), 'Achats et colis');
});
