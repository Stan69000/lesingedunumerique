// La salle de jeux, sur le site construit (dist/) : tout jeu publié par l'admin
// doit y avoir une entrée, même inconnu du rangement. Lancer après `npm run build`.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const racine = fileURLToPath(new URL('../', import.meta.url));
const page = `${racine}dist/sensibilisation/jeux/index.html`;
const skip = !existsSync(page) && 'dist/ absent';
const html = skip ? '' : readFileSync(page, 'utf8');
const { games } = JSON.parse(readFileSync(`${racine}src/data/jeux.json`, 'utf8'));
// La liste de A à Z cite tout : on regarde ce qui la précède.
const salle = html.split('<details class="liste"')[0];

test('chaque jeu a une seule entrée dans la salle, et une ligne dans la liste', { skip }, () => {
  for (const { slug } of games) {
    const lien = `href="/sensibilisation/jeux/${slug}/"`;
    assert.equal(salle.split(lien).length - 1, 1, `${slug} dans la salle`);
    assert.equal(html.split(lien).length - 1, 2, `${slug} dans la page`);
  }
});

test('le nombre annoncé correspond aux bornes jouables', { skip }, () => {
  const [, annonce] = salle.match(/Tout est allumé : (\d+) jeu/) ?? [];
  const vedettes = salle.split('data-vedette').length - 1;
  const bornes = salle.split('class="borne"').length - 1;
  const projets = salle.split('data-projet').length - 1;
  assert.equal(Number(annonce), vedettes + bornes - projets);
});

test('un jeu en projet n’a ni lien ni page', { skip }, () => {
  assert.equal(html.includes('/sensibilisation/jeux/la-rumeur/'), games.some((g) => g.slug === 'la-rumeur'));
});
