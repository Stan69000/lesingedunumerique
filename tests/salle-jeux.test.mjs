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

test('le nombre annoncé correspond aux bornes', { skip }, () => {
  const [, annonce] = salle.match(/Tout est allumé : (\d+) jeu/) ?? [];
  const vedettes = salle.split('data-vedette').length - 1;
  const bornes = salle.split('class="borne"').length - 1;
  assert.equal(Number(annonce), vedettes + bornes);
});

test('l’ancienne page Sensibilisation mène à la salle, le menu aussi', { skip }, () => {
  assert.equal(existsSync(`${racine}dist/sensibilisation/index.html`), false);
  const regles = readFileSync(`${racine}dist/.htaccess`, 'utf8');
  assert.match(regles, /RewriteRule \^\(sensibilisation\|jeux\)\/\?\$ \/sensibilisation\/jeux\/ \[L,R=301\]/);
  const accueil = readFileSync(`${racine}dist/index.html`, 'utf8');
  assert.ok(accueil.includes('href="/sensibilisation/jeux/"'));
  assert.equal(accueil.includes('href="/sensibilisation/"'), false);
});
