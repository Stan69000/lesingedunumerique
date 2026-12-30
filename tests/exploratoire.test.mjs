import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { correspond, rechercheMesurable } from '../src/lib/exploratoire-client.mjs';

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
  const publics = new Set(['slug', 'title', 'url', 'author', 'organization', 'description', 'interest', 'audience', 'theme', 'subtheme', 'format', 'access', 'accessDetails', 'license', 'language', 'origin', 'checkedAt', 'publishedAt']);
  const resources = Array.isArray(catalog) ? catalog : catalog.resources;
  for (const r of resources) {
    for (const key of Object.keys(r)) assert.ok(publics.has(key), `champ non public : ${key}`);
    assert.match(r.url, /^https:\/\//);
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
