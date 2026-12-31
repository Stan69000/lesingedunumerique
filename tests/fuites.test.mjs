import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { MIN_FUITES, URGENCE, chercher, chiffresDuMois, donneesCitees, lireListe, normaliser } from '../src/lib/fuites.mjs';

const lire = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const fiche = (nom, plus = {}) => ({ nom, jour: '2026-12-10', statut: 'confirme', donnees: ['contact'], identite: true, connu: true, ...plus });
const noms = (liste, saisie) => chercher(liste, saisie).map((i) => i.nom);

test('la recherche ignore accents, majuscules et ponctuation', () => {
  assert.equal(normaliser('  L’Hôpital-Privé '), 'l hopital prive');
  const liste = [fiche('Hôpital de Saint-Étienne'), fiche('Sartrouville'), fiche('Ville de Lyon'), fiche('SFR')];
  assert.deepEqual(noms(liste, 'saint etienne'), ['Hôpital de Saint-Étienne']);
  assert.deepEqual(noms(liste, 'ville'), ['Ville de Lyon']);
  assert.deepEqual(noms(liste, 'sartrou ville'), ['Sartrouville']);
  assert.deepEqual(noms(liste, 'sfr'), ['SFR']);
});

test('une saisie trop courte ou sans lettre ne renvoie rien', () => {
  for (const q of ['', ' ', 'a', '!!', '<b>']) assert.deepEqual(chercher([fiche('Abc')], q), []);
});

test('le nom exact passe avant les noms plus longs, sans changer l’ordre du reste', () => {
  assert.deepEqual(noms([fiche('Orange Bank'), fiche('Orange Business'), fiche('Orange')], 'orange'), ['Orange', 'Orange Bank', 'Orange Business']);
});

test('une simple affirmation de pirates ne coche aucune donnée', () => {
  assert.deepEqual(donneesCitees(fiche('A', { statut: 'revendique' })), []);
  assert.deepEqual(donneesCitees(fiche('A', { statut: 'en-cours' })), ['contact']);
});

test('une liste illisible est refusée', () => {
  const bonne = { depuis: '2026-11-26', maj: 1, incidents: [fiche('A')] };
  assert.equal(lireListe(bonne), bonne);
  for (const mauvaise of [null, {}, { ...bonne, depuis: 'hier' }, { ...bonne, incidents: [] }, { ...bonne, maj: '1' }]) assert.throws(() => lireListe(mauvaise));
});

test('les chiffres portent sur le dernier mois complet, confirmé, au contenu connu', () => {
  const nov = Array.from({ length: 40 }, () => fiche('N', { jour: '2026-11-28', donnees: ['iban'] }));
  const dec = [
    ...Array.from({ length: 30 }, () => fiche('D')),
    ...Array.from({ length: 10 }, () => fiche('D', { donnees: ['mot-de-passe'], identite: false })),
    ...Array.from({ length: 50 }, () => fiche('D', { statut: 'revendique' })),
    ...Array.from({ length: 50 }, () => fiche('D', { donnees: [], identite: false, connu: false })),
  ];
  const liste = { depuis: '2026-11-26', incidents: [...nov, ...dec] };
  const janvier = chiffresDuMois(liste, '2027-01-15');
  assert.equal(janvier.mois, '2026-12');
  assert.equal(janvier.total, 40);
  assert.deepEqual([janvier.parts.contact, janvier.parts.nom, janvier.parts['mot-de-passe'], janvier.parts.iban], [75, 75, 25, 0]);
  assert.equal(chiffresDuMois(liste, '2026-12-31').mois, '2026-12', 'novembre est incomplet');
  assert.equal(chiffresDuMois({ depuis: '2026-11-26', incidents: dec.slice(0, MIN_FUITES - 1) }, '2027-01-15'), null);
});

test('situations, relais et ordre d’urgence parlent des mêmes données', () => {
  const ids = JSON.parse(lire('src/data/fuites-situations.json')).map((s) => s.id).sort();
  assert.deepEqual([...URGENCE].sort(), ids);
  const relais = lire('public/fuites-calendrier.php').match(/FUITES_DONNEES = \[([\s\S]*?)\];/)[1];
  assert.deepEqual([...new Set([...relais.matchAll(/=> '([^']+)'/g)].map((m) => m[1]))].sort(), ids);
});

test('le nom cherché ne quitte jamais l’appareil et n’est jamais lu comme du HTML', () => {
  const page = lire('src/pages/mes-donnees-ont-fuite.astro');
  assert.deepEqual(page.match(/fetch\([^,)]*/g), ["fetch('/fuites-calendrier.php'"]);
  assert.doesNotMatch(page, /innerHTML|insertAdjacentHTML|set:html|localStorage|sessionStorage|sendBeacon/);
  assert.doesNotMatch(lire('public/fuites-calendrier.php'), /\$_(GET|POST|REQUEST|COOKIE)|QUERY_STRING|REQUEST_URI/);
});
