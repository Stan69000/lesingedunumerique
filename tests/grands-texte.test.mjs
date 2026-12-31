import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { couperTitre, melange, minutes, relier, typographier } from '../src/lib/grands-texte.mjs';

const chemin = (rel) => new URL(`../${rel}`, import.meta.url);
const fiches = [{ terme: 'Hameçonnage', aussi: ['phishing'] }, { terme: 'QR code' }];

test('un mot du lexique n’est relié qu’une fois, même par un synonyme', () => {
  const vus = new Set();
  const liens = ['Le phishing, ou hameçonnage.', 'Un QR code et un phishing.'].flatMap((t) => relier(t, fiches, vus)).filter((m) => m.href);
  assert.deepEqual(liens, [{ text: 'phishing', href: '/lexique/#hameconnage' }, { text: 'QR code', href: '/lexique/#qr-code' }]);
});

test('aucun caractère n’est perdu en reliant, et le HTML reste du texte', () => {
  const texte = 'Un <b>QR code</b> : pourquoi ?';
  assert.equal(relier(texte, fiches, new Set()).map((m) => m.text).join(''), typographier(texte));
});

test('les espaces insécables suivent les usages français', () => {
  assert.equal(typographier("« C'est quoi ? »"), '«\u00a0C’est quoi\u00a0?\u00a0»');
  assert.equal(typographier('à 18:42'), 'à 18:42');
});

test('le titre se coupe en deux sans rien perdre', () => {
  assert.deepEqual(couperTitre('Ce que cache un QR code'), ['Ce que cache', 'un QR code']);
  assert.deepEqual(couperTitre('Vos mots'), ['Vos mots', '']);
});

test('les étapes sont toutes proposées, jamais la bonne en premier', () => {
  for (const n of [3, 4, 5, 6]) {
    assert.deepEqual([...melange(n)].sort(), Array.from({ length: n }, (_, i) => i));
    assert.notEqual(melange(n)[0], 0);
  }
  assert.equal(minutes(['mot '.repeat(600)]), 3);
  assert.equal(minutes([]), 1);
});

test('un grand décryptage de l’admin ne prend l’adresse d’aucune autre page', () => {
  const pilotes = JSON.parse(readFileSync(chemin('src/data/grands-decryptages.json'), 'utf8')).map((d) => d.slug);
  for (const f of readdirSync(chemin('src/content/mensuels')).filter((n) => n.endsWith('.json'))) {
    const slug = f.slice(0, -5);
    assert.match(slug, /^[a-z0-9-]+$/);
    assert.ok(!pilotes.includes(slug) && !existsSync(chemin(`src/content/briefs/${slug}.md`)), slug);
  }
});
