import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { correspond, rechercheMesurable } from '../src/lib/exploratoire-client.mjs';
import { adresseInterne, autresFormations, besoinsCouverts, dureeLisible, enPlusieursFois, formationValide, inscriptionsOuvertes, tientDans, trier } from '../src/lib/formations.mjs';

test('recherche : tous les mots, sans accents ni casse', () => {
  assert.equal(correspond('securite MOTS', 'Sécurité des mots de passe'), true);
  assert.equal(correspond('sécurité vidéo', 'Sécurité des mots de passe'), false);
  assert.equal(correspond('', 'peu importe'), true);
});

test('une recherche qui ressemble à une donnée personnelle n’est jamais mesurée', () => {
  assert.equal(rechercheMesurable('arnaque colis'), 'arnaque colis');
  for (const q of ['ab', 'camille@example.org', '0612345678', 'https://exemple.org', 'un deux trois quatre cinq six']) {
    assert.equal(rechercheMesurable(q), null, q);
  }
});

test('le catalogue du dépôt ne contient que des champs publics', () => {
  const catalog = JSON.parse(readFileSync(new URL('../src/data/exploratoire.json', import.meta.url), 'utf8'));
  const publics = new Set(['slug', 'title', 'url', 'author', 'organization', 'description', 'interest', 'audience', 'theme', 'subtheme', 'format', 'access', 'accessDetails', 'license', 'language', 'origin', 'checkedAt', 'publishedAt', 'formation']);
  const blocPublic = new Set(['id', 'officialTitle', 'pick', 'kind', 'need', 'level', 'prerequisites', 'modalities', 'durationMin', 'durationMax', 'stepMin', 'stepMax', 'account', 'certificate', 'enrollEnd', 'courseEnd', 'advice', 'related', 'tested', 'favorite', 'note']);
  const resources = Array.isArray(catalog) ? catalog : catalog.resources;
  // Anciennes adresses et formation du mois : une adresse, un titre, un motif, un mois. Rien d'interne.
  for (const x of catalog.retired ?? []) assert.deepEqual(Object.keys(x).sort(), ['reason', 'slug', 'title']);
  if (catalog.featured) assert.deepEqual(Object.keys(catalog.featured).sort(), ['month', 'slug']);
  for (const r of resources) {
    for (const key of Object.keys(r)) assert.ok(publics.has(key), `champ non public : ${key}`);
    assert.match(r.url, /^https:\/\//);
    if (r.formation) {
      for (const key of Object.keys(r.formation)) assert.ok(blocPublic.has(key), `champ de formation non public : ${key}`);
      assert.ok(formationValide(r.formation), `bloc formation incomplet : ${r.slug}`);
      for (const liee of r.formation.related) assert.ok(adresseInterne(liee), `ressource liée mal écrite : ${liee}`);
    }
  }
});

test('les listes « Transparence » sont identiques dans le formulaire et dans le contrôle PHP', () => {
  const lire = (chemin) => readFileSync(new URL(chemin, import.meta.url), 'utf8');
  const page = lire('../src/pages/ressources/proposer.astro');
  const php = lire('../public/exploratoire-proposition.php');
  for (const [js, constante] of [['relations', 'EXPLORATOIRE_RELATIONS'], ['commercial', 'EXPLORATOIRE_COMMERCIAL']]) {
    const listeJs = page.match(new RegExp(`const ${js} = (\\[.*\\]);`))?.[1];
    const listePhp = php.match(new RegExp(`const ${constante} = (\\[.*\\]);`))?.[1];
    assert.ok(listeJs && listePhp, constante);
    assert.equal(listeJs, listePhp);
  }
});

const bloc = (over = {}) => ({
  id: 'exemple', officialTitle: '', pick: '', kind: 'Cours complet', need: 'Repérer une arnaque', level: '', prerequisites: '', modalities: '',
  durationMin: null, durationMax: null, stepMin: null, stepMax: null, account: 'inconnu', certificate: 'inconnu', enrollEnd: '', courseEnd: '',
  advice: '', related: [], tested: false, favorite: false, note: '', ...over,
});
const fiche = (slug, title, over = {}) => ({ slug, title, formation: bloc(over) });

test('formation : un bloc incomplet ou mal formé est refusé', () => {
  assert.equal(formationValide(bloc()), true);
  for (const over of [{ id: '' }, { id: 'Avec Majuscule' }, { kind: '' }, { need: '' }, { durationMax: 0 }, { durationMax: '30' }, { account: 'peut-être' }, { enrollEnd: '03/07/2027' }, { related: 'x' }]) {
    assert.equal(formationValide(bloc(over)), false, JSON.stringify(over));
  }
  assert.equal(formationValide(null), false);
});

test('formation : les durées se lisent sans calcul', () => {
  assert.equal(dureeLisible(null, null), '');
  assert.equal(dureeLisible(5, 5), '5 minutes');
  assert.equal(dureeLisible(null, 30), '30 minutes');
  assert.equal(dureeLisible(25, 45), '25 à 45 minutes');
  assert.equal(dureeLisible(45, 120), '45 minutes à 2 heures');
  assert.equal(dureeLisible(75, 135), '1 h 15 à 2 h 15');
  assert.equal(dureeLisible(60, 60), '1 heure');
  assert.equal(dureeLisible(1200, 1200), '20 heures');
  assert.equal(dureeLisible(120, 240), '2 à 4 heures');
  assert.equal(enPlusieursFois(120), false);
  assert.equal(enPlusieursFois(121), true);
  assert.equal(enPlusieursFois(null), false);
});

test('formation : le temps disponible se compare à la durée maximale, une durée inconnue n’apparaît que sans limite', () => {
  assert.equal(tientDans(30, 30), true);
  assert.equal(tientDans(30, 45), false);
  assert.equal(tientDans(30, null), false);
  assert.equal(tientDans(0, null), true);
  assert.equal(tientDans(0, 1200), true);
});

test('formation : les inscriptions ferment après le jour de clôture, à l’heure de Paris', () => {
  assert.equal(inscriptionsOuvertes('', new Date('2030-01-01T00:00:00Z')), true);
  // 3 juillet 2027, 23 h 30 à Paris : encore ouvert. Une heure plus tard : clos.
  assert.equal(inscriptionsOuvertes('2027-07-03', new Date('2027-07-03T21:30:00Z')), true);
  assert.equal(inscriptionsOuvertes('2027-07-03', new Date('2027-07-03T22:30:00Z')), false);
});

test('formation : coups de cœur en tête, besoins dans l’ordre de l’admin, suggestions du même besoin d’abord', () => {
  const a = fiche('a', 'Zèbre', { favorite: true, need: 'En parler avec un ado' });
  const b = fiche('b', 'Abeille');
  const c = fiche('c', 'Chat', { need: 'En parler avec un ado' });
  const d = fiche('d', 'Daim', { need: 'Un besoin nouveau' });
  assert.deepEqual(trier([b, c, a]).map((r) => r.slug), ['a', 'b', 'c']);
  assert.deepEqual(besoinsCouverts([d, c, b]), ['Repérer une arnaque', 'En parler avec un ado', 'Un besoin nouveau']);
  assert.deepEqual(autresFormations([a, b, c, d], c).map((r) => r.slug), ['a', 'b', 'd']);
  assert.deepEqual(autresFormations([a, b, c, d], c, 2).map((r) => r.slug), ['a', 'b']);
});

test('formation : une ressource liée est une adresse interne du site', () => {
  assert.equal(adresseInterne('/chansons/mon-titre/'), true);
  for (const v of ['chansons/mon-titre/', '/chansons/mon-titre', 'https://exemple.org/', '/Chansons/X/', '']) assert.equal(adresseInterne(v), false, v);
});
