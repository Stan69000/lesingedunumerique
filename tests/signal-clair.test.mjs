import { test } from 'node:test';
import assert from 'node:assert/strict';
import { remplacerArnaques, versAlertes } from '../src/lib/signal-clair.mjs';

const maintenant = Date.parse('2026-12-27T12:00:00Z');
const story = (title, extra = {}) => ({ id: 'x', slug: 'un-sujet', title, summary: '', publishedAt: '2026-12-26T12:00:00Z', sourceCount: 2, ...extra });
const titres = (liste) => versAlertes(liste, maintenant).map((a) => a.title);

test('garde les arnaques et les données volées, écarte les sujets voisins et les revues de presse', () => {
  const gardes = [
    'Dayuse piraté : vol de données et arnaques sur WhatsApp',
    'Les faux téléchargements de GTA 6 pour PC inondent le Web',
    'Près de 139 000 numéros de carte de presse dans la nature : les données privées des journalistes menacées',
  ];
  const ecartes = [
    'GTA 6 opère un changement historique qui va faire des mécontents',
    'Ep.807 - Fraudes et IA : deepfakes, KYC, LLMjacking',
    'Libre et open source express: faux sites d’info, associations et logiciels libres',
    '☕ L’Expresso cyber du matin : une campagne de vishing',
  ];
  assert.deepEqual(titres([...gardes, ...ecartes].map((t) => story(t))), gardes);
});

test('écarte les alertes trop anciennes, sans date ou à l’adresse douteuse', () => {
  assert.deepEqual(titres([
    story('Arnaque ancienne', { publishedAt: '2026-10-01T00:00:00Z' }),
    story('Arnaque sans date', { publishedAt: null }),
    story('Arnaque piégée', { slug: '../../ailleurs' }),
  ]), []);
  assert.deepEqual(versAlertes(undefined, maintenant), []);
});

test('ne montre pas un résumé en anglais et coupe les longs résumés au mot', () => {
  const [anglais] = versAlertes([story('Arnaque', { summary: 'The FBI warns of a scam that targets startups.' })], maintenant);
  assert.equal(anglais.summary, '');
  const [long] = versAlertes([story('Arnaque', { summary: 'Les escrocs visent les familles dans toute la France. '.repeat(10) })], maintenant);
  assert.ok(long.summary.length <= 201 && long.summary.endsWith('…'), long.summary);
});

test('sans réponse du Signal Clair, la veille habituelle reste intacte', () => {
  const veille = { sections: [{ key: 'arnaques', articles: [{ id: 1 }] }, { key: 'failles', articles: [{ id: 2 }] }], allArticles: [] };
  assert.equal(remplacerArnaques(veille, null), veille);
  const remplacee = remplacerArnaques(veille, [{ id: 3 }]);
  assert.deepEqual(remplacee.allArticles.map((a) => a.id), [3, 2]);
  assert.equal(remplacee.sections[0].origine, 'signal-clair');
});
