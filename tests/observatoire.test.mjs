import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  attribuer,
  codeAtelier,
  etatSession,
  lienReprise,
  lireReprise,
  DUREE_VISITE_MS,
  evenementARelayer,
  jourParis,
  limiteur,
  provenanceEntree,
  svgSur,
  valeurReponse,
} from '../src/lib/observatoire.mjs';

// 21/12/2026 à 10 h, heure de Paris (UTC+1).
const MATIN = Date.UTC(2026, 11, 21, 9, 0, 0);
const stocker = (visite) => JSON.stringify(visite);

test('jour de Paris, y compris autour de minuit UTC', () => {
  assert.equal(jourParis(MATIN), '2026-12-21');
  assert.equal(jourParis(Date.UTC(2026, 11, 21, 23, 30)), '2026-12-22');
  assert.equal(jourParis(Date.UTC(2026, 6, 14, 22, 30)), '2026-07-15');
});

test('entrée depuis un site externe : seul l’hôte est retenu', () => {
  const r = attribuer({ referrer: 'https://www.ac-lyon.fr/pages/ressources?eleve=42#x', utm: null, maintenant: MATIN });
  assert.equal(r.a, 'h:www.ac-lyon.fr');
  assert.deepEqual(r.visite, { a: 'h:www.ac-lyon.fr', t: MATIN, d: '2026-12-21' });
  assert.doesNotMatch(JSON.stringify(r), /ressources|eleve/);
});

test('entrée par utm_source : prioritaire et normalisé', () => {
  const r = attribuer({ referrer: 'https://lesingedunumerique.fr/', utm: ' Newsletter Décembre ', maintenant: MATIN });
  assert.equal(r.a, 'u:newsletterdcembre');
  assert.equal(provenanceEntree({ referrer: '', utm: '%%%' }), null);
});

test('une nouvelle entrée externe remplace la visite retenue', () => {
  const stocke = stocker({ a: 'h:google.com', t: MATIN - 60_000, d: '2026-12-21' });
  const r = attribuer({ referrer: 'https://e-ndc.org/', stocke, maintenant: MATIN });
  assert.equal(r.a, 'h:e-ndc.org');
});

test('page suivante moins de 30 min après : provenance prolongée et heure rafraîchie', () => {
  const stocke = stocker({ a: 'h:google.com', t: MATIN - 29 * 60_000, d: '2026-12-21' });
  const r = attribuer({ referrer: 'https://lesingedunumerique.fr/blog/', stocke, maintenant: MATIN });
  assert.equal(r.a, 'h:google.com');
  assert.equal(r.visite.t, MATIN);
});

test('référent interne www ou hôte courant (préproduction) : pas une entrée', () => {
  const stocke = stocker({ a: 'u:octet', t: MATIN - 1000, d: '2026-12-21' });
  assert.equal(attribuer({ referrer: 'https://www.lesingedunumerique.fr/', stocke, maintenant: MATIN }).a, 'u:octet');
  assert.equal(attribuer({ referrer: 'http://localhost:4321/jeux/', hoteCourant: 'localhost', stocke, maintenant: MATIN }).a, 'u:octet');
});

test('expiration après 30 min d’inactivité : visite oubliée', () => {
  const stocke = stocker({ a: 'h:google.com', t: MATIN - DUREE_VISITE_MS, d: '2026-12-21' });
  const r = attribuer({ referrer: 'https://lesingedunumerique.fr/', stocke, maintenant: MATIN });
  assert.equal(r.a, null);
  assert.equal(r.visite, null);
});

test('changement de jour de Paris : visite oubliée même à moins de 30 min', () => {
  const minuitPasse = Date.UTC(2026, 11, 21, 23, 5); // 00 h 05 à Paris le 22
  const stocke = stocker({ a: 'h:google.com', t: minuitPasse - 10 * 60_000, d: '2026-12-21' });
  const r = attribuer({ referrer: 'https://lesingedunumerique.fr/', stocke, maintenant: minuitPasse });
  assert.equal(r.a, null);
  assert.equal(r.visite, null);
});

test('accès direct sans visite retenue : rien, « direct » n’est jamais retenu', () => {
  const r = attribuer({ referrer: '', utm: null, stocke: null, maintenant: MATIN });
  assert.deepEqual(r, { a: null, visite: null });
});

test('accès sans référent dans un onglet où une visite est en cours : prolongée', () => {
  const stocke = stocker({ a: 'h:qwant.com', t: MATIN - 5 * 60_000, d: '2026-12-21' });
  assert.equal(attribuer({ referrer: '', stocke, maintenant: MATIN }).a, 'h:qwant.com');
});

test('stockage abîmé ou falsifié : ignoré', () => {
  for (const stocke of ['{', '"x"', stocker({ a: 'h:<script>', t: MATIN, d: '2026-12-21' }), stocker({ a: 'direct', t: MATIN, d: '2026-12-21' }), stocker({ a: 'h:a.fr', t: 'hier', d: '2026-12-21' })]) {
    assert.deepEqual(attribuer({ referrer: '', stocke, maintenant: MATIN }), { a: null, visite: null }, stocke);
  }
});

test('référent d’application Android : identifiant retenu', () => {
  assert.equal(provenanceEntree({ referrer: 'android-app://com.linkedin.android/', utm: null }), 'h:com.linkedin.android');
});

test('code d’atelier : 6 caractères A-Z0-9, saisie tolérante', () => {
  assert.equal(codeAtelier('AB12CD'), 'AB12CD');
  assert.equal(codeAtelier(' ab12cd '), 'AB12CD');
  assert.equal(codeAtelier('AB1-2CD'), 'AB12CD');
  for (const faux of ['AB12C', 'AB12CDE', 'AB12C!', '', null, undefined, 123456]) assert.equal(codeAtelier(faux), null, String(faux));
});

test('lien de reprise : la clé reste après le #, relue telle quelle', () => {
  const cle = 'a'.repeat(21) + '_-B9' + 'c'.repeat(18);
  const lien = lienReprise('https://lesingedunumerique.fr', 'AB12CD', cle);
  assert.equal(lien, `https://lesingedunumerique.fr/atelier/#reprise=AB12CD.${cle}`);
  assert.deepEqual(lireReprise(new URL(lien).hash), { code: 'AB12CD', cle });
  assert.deepEqual(lireReprise(`reprise=ab12cd.${cle}`), { code: 'AB12CD', cle });
  for (const faux of ['', '#', '#reprise=', '#reprise=AB12CD', `#reprise=AB12C.${cle}`, '#reprise=AB12CD.court', `#reprise=AB12CD.${cle}<`, null]) {
    assert.equal(lireReprise(faux), null, String(faux));
  }
});

test('état de session : terminée, expirée ou ouverte', () => {
  const t = Date.parse('2026-12-21T10:00:00Z');
  assert.equal(etatSession({ endedAt: t - 1000, expiresAt: t + 3_600_000 }, t), 'termine');
  assert.equal(etatSession({ endedAt: null, expiresAt: t - 1 }, t), 'expire');
  assert.equal(etatSession({ endedAt: null, expiresAt: new Date(t - 1).toISOString() }, t), 'expire');
  assert.equal(etatSession({ endedAt: null, expiresAt: t + 60_000 }, t), 'ouvert');
  assert.equal(etatSession({ endedAt: null, expiresAt: '' }, t), 'ouvert');
});

test('QR code : SVG simple accepté, contenu actif refusé', () => {
  const qr = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 29 29" shape-rendering="crispEdges"><path fill="#fff" d="M0 0h29v29H0z"/><path stroke="#000" d="M4 4.5h7"/></svg>';
  assert.equal(svgSur(qr), true);
  assert.equal(svgSur(`  ${qr}\n`), true);
  const refuses = [
    '<div><svg></svg></div>',
    '<?xml version="1.0"?><svg></svg>',
    '<svg><script>alert(1)</script></svg>',
    '<svg onload="alert(1)"></svg>',
    '<svg><path ONCLICK = "x"/></svg>',
    '<svg><a href="javascript:alert(1)"><path/></a></svg>',
    '<svg><foreignObject><div/></foreignObject></svg>',
    '<svg><image href="https://exemple.fr/x.png"/></svg>',
    '<svg><use xlink:href="#a"/></svg>',
    '<svg><path/>',
    null,
    42,
  ];
  for (const svg of refuses) assert.equal(svgSur(svg), false, String(svg));
});

test('relais v2 : forme vérifiée, provenance, atelier et intégration ajoutés s’ils manquent', () => {
  assert.deepEqual(
    evenementARelayer({ v: 2, type: 'game_start', play: 'abcdefgh' }, { src: 'h:google.com', ws: 'AB12CD' }),
    { v: 2, type: 'game_start', play: 'abcdefgh', src: 'h:google.com', ws: 'AB12CD', embed: 'site' },
  );
  assert.deepEqual(
    evenementARelayer({ v: 2, type: 'game_view', embed: 'atelier', src: 'u:jeu', ws: 'ZZZZZZ' }, { src: 'h:x.fr', ws: 'AB12CD' }),
    { v: 2, type: 'game_view', embed: 'atelier', src: 'u:jeu', ws: 'ZZZZZZ' },
  );
  assert.deepEqual(evenementARelayer({ v: 2, type: 'heartbeat' }), { v: 2, type: 'heartbeat', embed: 'site' });
  for (const faux of [null, 'game_start', [], { type: 'start' }, { v: 1, type: 'game_start' }, { v: 2 }, { v: 2, type: '' }, { v: 2, type: 3 }]) {
    assert.equal(evenementARelayer(faux, { src: 'h:a.fr' }), null, JSON.stringify(faux));
  }
});

test('battements de cœur : un au plus toutes les 30 s', () => {
  const passe = limiteur(30_000);
  assert.equal(passe(0), true);
  assert.equal(passe(10_000), false);
  assert.equal(passe(29_999), false);
  assert.equal(passe(30_000), true);
  assert.equal(passe(45_000), false);
});

test('réponses de fin de partie : valeurs fermées du contrat v2', () => {
  assert.equal(valeurReponse('learned', 'un_peu'), 'learned:un_peu');
  assert.equal(valeurReponse('learned', 'passe'), 'learned:passe');
  assert.equal(valeurReponse('context', 'mediatheque'), 'context:mediatheque');
  assert.equal(valeurReponse('context', 'beaucoup'), null);
  assert.equal(valeurReponse('age', '12'), null);
});
