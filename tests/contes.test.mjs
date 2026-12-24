import { test } from 'node:test';
import assert from 'node:assert/strict';
import { creerSuivi, DELAI_PAGE_MS } from '../src/lib/contes-mesure.mjs';

function lire(t, total, depart = 0) {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const vus = [];
  const suivi = creerSuivi(total, (e) => vus.push(e), depart);
  suivi.voir([depart]);
  const aller = (pages, ms = DELAI_PAGE_MS) => { suivi.commencer(); suivi.voir(pages); t.mock.timers.tick(ms); };
  return { vus, suivi, aller };
}

test('une lecture complète envoie chaque étape une fois, dans l’ordre', (t) => {
  const { vus, aller } = lire(t, 24);
  for (let i = 1; i < 24; i++) aller([i]);
  for (let i = 22; i >= 0; i--) aller([i]);
  assert.deepEqual(vus, ['lecture', 'p25', 'p50', 'p75', 'fin']);
});

test('le livre ouvert compte ses deux pages', (t) => {
  const { vus, aller } = lire(t, 26);
  for (let i = 1; i < 25; i += 2) aller([i, i + 1]);
  aller([25]);
  assert.deepEqual(vus, ['lecture', 'p25', 'p50', 'p75', 'fin']);
});

test('ouvrir la page sans tourner n’est pas une lecture', (t) => {
  const { vus } = lire(t, 24);
  t.mock.timers.tick(60_000);
  assert.deepEqual(vus, []);
});

test('feuilleter vite ou sauter à la fin ne finit pas le conte', (t) => {
  const { vus, aller } = lire(t, 24);
  for (let i = 1; i < 24; i++) aller([i], 300);
  aller([23]);
  assert.deepEqual(vus, ['lecture']);
});

test('reprendre plus tard finit la lecture sans recompter le début', (t) => {
  const { vus, aller } = lire(t, 24, 14);
  for (let i = 15; i < 24; i++) aller([i]);
  assert.deepEqual(vus, ['p75', 'fin']);
});

test('reprendre au début compte une nouvelle lecture', (t) => {
  const { vus, suivi, aller } = lire(t, 24, 23);
  suivi.recommencer();
  for (let i = 0; i < 24; i++) aller([i]);
  assert.deepEqual(vus, ['lecture', 'p25', 'p50', 'p75', 'fin']);
});
