import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import sharp from 'sharp';
import { COEUR, HAUTEUR, LARGEUR, LETTRES, bleuir, cacher, differences, groupes, lire, paysage, pixelsLettre, remplir } from '../src/lib/images-cachees.mjs';

const lireFichier = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const page = lireFichier('src/pages/veille/briefs/ce-que-cachent-les-images.astro');
const source = paysage();

test('le paysage est toujours le même et entièrement opaque', () => {
  assert.equal(source.length, LARGEUR * HAUTEUR * 4);
  assert.deepEqual(paysage(), source);
  assert.equal(LARGEUR * HAUTEUR, 7600);
  for (let i = 3; i < source.length; i += 4) assert.equal(source[i], 255);
});

test('un mot caché se relit à l’identique, avec accents et émoticônes', () => {
  for (const mot of ['banane', 'é', 'Le Singe du Numérique', 'où ça ?', '🐒'.repeat(12), '漢'.repeat(24)]) {
    const image = cacher(source, mot);
    assert.equal(lire(image), mot);
    assert.equal(groupes(image).length, [...mot].length + 1);
  }
  assert.throws(() => cacher(source, 'a'.repeat(256)), RangeError);
});

test('cacher un mot change seulement le bleu, d’un seul cran', () => {
  const image = cacher(source, 'banane');
  const change = new Set(differences(source, image));
  assert.ok(change.size > 0 && change.size <= 56);
  source.forEach((v, i) => assert.equal(Math.abs(v - image[i]), i % 4 === 2 && change.has(i >> 2) ? 1 : 0));
});

test('la loupe d’ouverture montre une vraie phrase', () => {
  const image = remplir(source, 'Bravo');
  const octets = Array.from({ length: 5 }, (_, n) => Array.from({ length: 8 }, (_, b) => image[(n * 8 + b) * 4 + 2] & 1).reduce((v, b) => v * 2 + b, 0));
  assert.equal(String.fromCharCode(...octets), 'Bravo');
});

test('le cœur est dans le soleil et reste visible une fois amplifié', () => {
  const image = bleuir(source, COEUR, 100);
  assert.deepEqual(differences(source, image), [...COEUR].sort((a, b) => a - b));
  for (const p of COEUR) {
    assert.ok(source[p * 4] > 240, 'hors du soleil');
    assert.equal(image[p * 4 + 2] - source[p * 4 + 2], 100, 'bleu écrêté');
  }
});

test('les cinq lettres forment BRAVO, sans se chevaucher ni sortir du dessin', () => {
  assert.equal(LETTRES.map((l) => l.lettre).join(''), 'BRAVO');
  const pixels = LETTRES.flatMap(pixelsLettre);
  assert.equal(new Set(pixels).size, pixels.length);
  assert.ok(pixels.every((p) => p >= 0 && p < LARGEUR * HAUTEUR));
  for (const l of LETTRES) assert.ok(pixelsLettre(l).every((p) => Math.abs((p % LARGEUR) - l.x) <= 5), l.lettre);
  assert.equal(differences(source, bleuir(source, pixels, 1)).length, pixels.length);
});

test('la recette annoncée est bien celle du pixel entouré sur le portrait', async () => {
  const { data, info } = await sharp(new URL('../public/decryptages/octet-pixels.webp', import.meta.url).pathname.replaceAll('%20', ' ')).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  assert.deepEqual([info.width, info.height], [504, 500]);
  const i = (138 * info.width + 213) * info.channels;
  const recette = JSON.parse(page.match(/RECETTE = (\[[\d, ]+\])/)[1]);
  recette.forEach((v, c) => assert.ok(Math.abs(v - data[i + c]) <= 1));
});

test('la page ne cite aucun numéro de version et ses images existent', () => {
  assert.doesNotMatch(page, /\b(iOS|iPadOS|macOS|Android|Windows) ?\d/i);
  for (const [, chemin] of page.matchAll(/["'](\/decryptages\/[^"']+)["']/g)) assert.ok(existsSync(new URL(`../public${chemin}`, import.meta.url)), chemin);
  for (const d of JSON.parse(lireFichier('src/data/grands-decryptages.json'))) {
    assert.ok(existsSync(new URL(`../src/pages/veille/briefs/${d.slug}.astro`, import.meta.url)), d.slug);
    assert.ok(existsSync(new URL(`../public${d.image}`, import.meta.url)), d.image);
  }
});

test('les cartes des réseaux disent la même chose que la page', () => {
  const [{ reseaux }] = JSON.parse(lireFichier('src/data/grands-decryptages.json'));
  const texte = page.replaceAll('&nbsp;', ' ');
  for (const t of [...reseaux.essentiel, reseaux.notion.titre, reseaux.question.question, ...reseaux.question.choix]) assert.ok(texte.includes(t), t);
});
