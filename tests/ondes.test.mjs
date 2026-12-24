import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { creerMesure } from '../src/lib/ondes-mesure.mjs';
import { choisir, correspond, ecrireEtat, lireEtat, nombrePages } from '../src/lib/ondes-catalogue.mjs';
import { catalogueFictif } from './ondes-catalogue-fictif.mjs';

const jouer = (m, de, a, pas = 0.25) => { for (let s = de; s <= a; s += pas) m.avance(s); };
const nouvelle = (duree = 100, etat) => { const vus = []; return { vus, m: creerMesure(duree, (e) => vus.push(e), etat) }; };

test('une écoute complète envoie chaque étape une fois, dans l’ordre', () => {
  const { m, vus } = nouvelle();
  m.lecture(0); jouer(m, 0, 100); m.fin();
  assert.deepEqual(vus, ['lecture', 's10', 'p25', 'p50', 'p75', 'p90', 'fin']);
});

test('sauter à la fin ne compte ni paliers ni écoute complète', () => {
  const { m, vus } = nouvelle();
  m.lecture(0); jouer(m, 0, 3); m.deplacement(97); jouer(m, 97, 100); m.fin();
  assert.deepEqual(vus, ['lecture']);
});

test('réécouter le même passage n’avance pas la progression', () => {
  const { m, vus } = nouvelle();
  m.lecture(0);
  for (let i = 0; i < 5; i++) { m.deplacement(0); jouer(m, 0, 15); }
  assert.deepEqual(vus, ['lecture', 's10']);
});

test('les boucles comptent une réécoute par passage, sans nouveaux paliers', () => {
  const { m, vus } = nouvelle();
  m.lecture(0); jouer(m, 0, 100); m.fin();
  for (let i = 0; i < 2; i++) { m.lecture(0); jouer(m, 0, 100); m.fin(); }
  assert.deepEqual(vus.slice(7), ['reecoute', 'reecoute']);
});

test('après un changement de page, rien n’est recompté', () => {
  const a = nouvelle();
  a.m.lecture(0); jouer(a.m, 0, 40);
  const b = nouvelle(100, JSON.parse(JSON.stringify(a.m.etat())));
  b.m.lecture(40); jouer(b.m, 40, 100); b.m.fin();
  assert.deepEqual([...a.vus, ...b.vus], ['lecture', 's10', 'p25', 'p50', 'p75', 'p90', 'fin']);
});

test('recherche tolérante aux accents, apostrophes et majuscules', () => {
  for (const q of ['ecole', 'ÉCOLE', 'lecole', 'l’école', "l'ecole", 'l ecole piege', 'coeur']) assert.ok(correspond(q, 'Les pièges de l’École du cœur'), q);
  assert.ok(!correspond('banque', 'Les pièges de l’École'));
});

const fiches = (n) => catalogueFictif(n).chansons.filter((c) => c.audio).map((c) => ({
  id: `chanson:${c.slug}`, type: 'chanson', titre: c.titre, publics: c.publics, themes: c.themes, format: c.style, ordre: c.ordre, date: Date.parse(c.publieeLe), duree: c.duree, recherche: c.titre,
}));

test('tri, filtres et pagination avec 1, 4 et 100 titres', () => {
  for (const n of [1, 4, 100]) {
    const f = fiches(n);
    const etat = lireEtat('');
    assert.equal(choisir(f, etat).length, n);
    assert.equal(nombrePages(n), Math.ceil(n / 12));
    for (const tri of ['nouveaute', 'duree', 'titre']) {
      const a = choisir(f, { ...etat, tri }).map((t) => t.id);
      assert.deepEqual(choisir([...f].reverse(), { ...etat, tri }).map((t) => t.id), a, `${tri} stable`);
    }
  }
  const cent = fiches(100);
  assert.deepEqual(choisir(cent, { ...lireEtat(''), tri: 'titre' }).slice(0, 3).map((t) => t.titre), ['Titre d’essai 1', 'Titre d’essai 2', 'Titre d’essai 3']);
  assert.ok(choisir(cent, { ...lireEtat(''), public: 'Lycée' }).every((t) => t.publics.includes('Lycée')));
});

test('l’adresse garde l’état et ignore les valeurs inconnues', () => {
  const connus = { type: ['', 'chanson'], public: ['', 'Familles'], theme: [''], format: [''] };
  const etat = lireEtat('?q=voix&type=chanson&public=Familles&tri=titre&page=3', connus);
  assert.deepEqual(lireEtat(ecrireEtat(etat), connus), etat);
  assert.deepEqual(lireEtat('?type=x&public=%3Cb%3E&tri=x&page=-2', connus), lireEtat(''));
  assert.equal(ecrireEtat(lireEtat('')), '');
});

const lireTout = (dir) => readdirSync(dir, { recursive: true, withFileTypes: true })
  .filter((f) => f.isFile() && /\.(html|json|xml|txt|js|mjs|css)$/.test(f.name))
  .map((f) => [`${f.parentPath}/${f.name}`, readFileSync(`${f.parentPath}/${f.name}`, 'utf8')]);

test('site construit : aucun brouillon ni lien de travail, et rubrique cohérente avec le catalogue', { skip: !existsSync('dist') || Boolean(process.env.ONDES_CATALOGUE) }, () => {
  const publiees = JSON.parse(readFileSync('src/data/ondes.json', 'utf8')).chansons.map((c) => c.slug);
  for (const [chemin, texte] of lireTout('dist')) {
    assert.doesNotMatch(texte, /suno\.(com|ai)/i, chemin);
    for (const [, slug] of texte.matchAll(/\/chansons\/([a-z0-9][a-z0-9-]*)/g)) {
      assert.ok(publiees.includes(slug), `${slug} hors catalogue dans ${chemin}`);
    }
  }
  assert.equal(existsSync('dist/chansons/index.html'), publiees.length > 0);
  const page = readFileSync('dist/a-ecouter/index.html', 'utf8');
  assert.match(page, /<link rel="canonical" href="https:\/\/lesingedunumerique\.fr\/a-ecouter\/"/);
  assert.equal((page.match(/<h1/g) ?? []).length, 1);
  assert.doesNotMatch(page, /<iframe|autoplay/);
  assert.doesNotMatch(readFileSync('dist/podcast.xml', 'utf8'), /\/chansons\/|lsdn\/ondes/);
});
