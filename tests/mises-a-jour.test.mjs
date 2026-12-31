import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { deviner, fichierAgenda, heureEnClair, lienGoogle, lireHeure, phrase, prochain } from '../src/lib/rendez-vous-maj.mjs';

const lire = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const appareils = JSON.parse(lire('src/data/mises-a-jour.json'));
const clair = (t) => `${t.getFullYear()}-${t.getMonth() + 1}-${t.getDate()} ${t.getHours()}:${t.getMinutes()}`;
const mois = { rythme: 'mois', jour: 0, heure: '18:00' };
const semaine = { rythme: 'semaine', jour: 5, heure: '09:30' };

test('le premier dimanche du mois, y compris au changement d’année', () => {
  assert.equal(clair(prochain(mois, new Date(2026, 11, 31, 12))), '2027-1-3 18:0');
  assert.equal(clair(prochain(mois, new Date(2027, 0, 3, 17, 59))), '2027-1-3 18:0');
  assert.equal(clair(prochain(mois, new Date(2027, 0, 3, 18))), '2027-2-7 18:0');
  // Le 1er août 2027 est un dimanche ; partir d'un 31 ne doit sauter aucun mois.
  assert.equal(clair(prochain(mois, new Date(2027, 6, 31, 20))), '2027-8-1 18:0');
  assert.equal(clair(prochain(mois, new Date(2027, 0, 31, 20))), '2027-2-7 18:0');
});

test('chaque semaine : aujourd’hui si l’heure n’est pas passée, sinon la semaine suivante', () => {
  assert.equal(clair(prochain(semaine, new Date(2027, 0, 1, 9))), '2027-1-1 9:30');
  assert.equal(clair(prochain(semaine, new Date(2027, 0, 1, 9, 30))), '2027-1-8 9:30');
  // Passage à l'heure d'été : 9 h 30 reste 9 h 30.
  assert.equal(clair(prochain(semaine, new Date(2027, 2, 27, 12))), '2027-4-2 9:30');
});

test('une heure vide ou illisible devient 18 h', () => {
  for (const h of ['', '25:00', 'abc', undefined]) assert.deepEqual(lireHeure(h), [18, 0]);
});

test('la phrase à dicter suit le rythme choisi', () => {
  assert.equal(phrase(mois, new Date(2027, 0, 3, 18)), 'Rappelle-moi chaque premier dimanche du mois à 18 h de vérifier mes mises à jour.');
  assert.equal(phrase(semaine, new Date(2027, 0, 1, 9, 30)), 'Rappelle-moi tous les vendredis à 9 h 30 de vérifier mes mises à jour.');
  assert.equal(heureEnClair(new Date(2027, 0, 1, 7, 5)), '7 h 05');
});

test('le fichier d’agenda est valide, répété, et ne contient aucun lien', () => {
  const ics = fichierAgenda(mois, new Date(2027, 0, 3, 18), { identifiant: 'essai', maintenant: new Date('2026-12-31T12:00:00.123Z') });
  assert.match(ics, /^BEGIN:VCALENDAR\r\nVERSION:2\.0\r\n/);
  assert.match(ics, /\r\nEND:VCALENDAR\r\n$/);
  assert.match(ics, /\r\nDTSTAMP:20261231T120000Z\r\n/);
  assert.match(ics, /\r\nDTSTART:20270103T180000\r\n/);
  assert.match(ics, /\r\nRRULE:FREQ=MONTHLY;BYDAY=1SU\r\n/);
  assert.match(ics, /DESCRIPTION:Ouvrir les réglages\\, puis/);
  assert.doesNotMatch(ics, /https?:|ATTACH|URL/);
  assert.equal(ics.replaceAll('\r\n', '').includes('\n'), false);
  for (const ligne of ics.split('\r\n')) assert.ok(Buffer.byteLength(ligne) <= 75, ligne);
  assert.match(fichierAgenda(semaine, new Date(2027, 0, 1, 9, 30), { identifiant: 'x' }), /RRULE:FREQ=WEEKLY;BYDAY=FR\r\n/);
});

test('le lien Google Agenda reprend la date, la répétition et le fuseau', () => {
  const url = new URL(lienGoogle(mois, new Date(2027, 0, 3, 23, 50), 'Europe/Paris'));
  assert.equal(url.origin + url.pathname, 'https://calendar.google.com/calendar/render');
  assert.equal(url.searchParams.get('dates'), '20270103T235000/20270104T000500');
  assert.equal(url.searchParams.get('recur'), 'RRULE:FREQ=MONTHLY;BYDAY=1SU');
  assert.equal(url.searchParams.get('ctz'), 'Europe/Paris');
});

test('l’appareil est deviné d’après le navigateur', () => {
  const mac = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Safari';
  assert.equal(deviner('Mozilla/5.0 (iPhone; CPU iPhone OS like Mac OS X)'), 'iphone');
  assert.equal(deviner(mac, 5), 'iphone');
  assert.equal(deviner(mac, 0), 'mac');
  assert.equal(deviner('Mozilla/5.0 (Linux; Android 10; K)'), 'android');
  assert.equal(deviner('Mozilla/5.0 (Windows NT 10.0; Win64; x64)'), 'windows');
  assert.equal(deviner('Mozilla/5.0 (X11; Linux x86_64)'), 'linux');
  assert.equal(deviner('Mozilla/5.0 (X11; CrOS x86_64 1.0)'), 'autre');
});

test('chaque écran d’entraînement mène au menu annoncé', () => {
  for (const a of appareils) {
    a.ecrans.forEach((e, i) => assert.equal(e.lignes[e.cible], a.ecrans[i + 1]?.titre ?? a.chemin.at(-1), a.id));
    assert.ok(a.chemin.includes(a.ecrans[0].titre), a.id);
    for (const l of a.aide) assert.match(l.href, /^https:\/\//);
  }
});

test('aucun numéro de version : l’information deviendrait fausse', () => {
  const textes = JSON.stringify(appareils.map(({ aide, ...reste }) => reste)) + lire('src/pages/suis-je-a-jour.astro');
  assert.doesNotMatch(textes, /\b(iOS|iPadOS|macOS|Android|Windows|Ubuntu|Mint|Fedora|Debian) ?\d/i);
});
