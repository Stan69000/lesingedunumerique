import test from 'node:test';
import assert from 'node:assert/strict';
import { lireReponse, parsePointDuJour, presenter } from '../src/lib/point-du-jour.mjs';

const item = (over = {}) => {
  const v = {
    title: 'TikTok sanctionné, PHP corrige ses failles, Adobe laisse choisir l&apos;IA',
    link: 'https://lesignalclair.fr/podcast/2026-12-18',
    audio: 'https://lesignalclair.fr/api/v1/podcast/2026-12-18/episode.mp3?v=340443a61ed40414',
    date: 'Fri, 18 Dec 2026 07:44:30 GMT',
    ...over,
  };
  return `<rss><channel><item><title>${v.title}</title><link>${v.link}</link><pubDate>${v.date}</pubDate><enclosure url="${v.audio}" length="1" type="audio/mpeg"/><itunes:duration>253</itunes:duration></item><item><title>Hier</title></item></channel></rss>`;
};

test('lit le dernier épisode du point du jour', () => {
  const e = parsePointDuJour(item());
  assert.equal(e.title, "TikTok sanctionné, PHP corrige ses failles, Adobe laisse choisir l'IA");
  assert.equal(e.url, 'https://lesignalclair.fr/podcast/2026-12-18');
  assert.equal(e.audioUrl, 'https://lesignalclair.fr/api/v1/podcast/2026-12-18/episode.mp3?v=340443a61ed40414');
  assert.equal(e.durationSec, 253);
  assert.equal(e.date.toISOString(), '2026-12-18T07:44:30.000Z');
});

test('écarte un flux vide, une date illisible ou un autre site', () => {
  assert.equal(parsePointDuJour('<rss><channel></channel></rss>'), null);
  assert.equal(parsePointDuJour(item({ date: 'hier' })), null);
  assert.equal(parsePointDuJour(item({ audio: 'https://exemple.fr/a.mp3' })), null);
});

const reponse = { title: 'Faille Apple', url: 'https://lesignalclair.fr/podcast/2026-12-24', audioUrl: 'https://lesignalclair.fr/api/v1/podcast/2026-12-24/episode.mp3?v=1', date: '2026-12-24T06:47:21.000Z', durationSec: 246 };

test('présente le même épisode au build et dans le navigateur', () => {
  const { meta, piste } = presenter(lireReponse(reponse));
  assert.equal(meta, 'Épisode du jeudi 24 décembre · 4 min 06');
  assert.equal(piste.t, 'actu');
  assert.equal(piste.src, reponse.audioUrl);
  assert.notEqual(piste.ed, presenter(lireReponse({ ...reponse, date: '2026-12-23T06:47:21.000Z' })).piste.ed);
});

test('écarte une réponse de l’admin incomplète ou qui mène ailleurs', () => {
  for (const over of [{ title: '' }, { url: 'https://exemple.fr/' }, { audioUrl: 'https://lesignalclair.fr.exemple.fr/a.mp3' }, { date: 'hier' }, { durationSec: 0 }]) {
    assert.equal(lireReponse({ ...reponse, ...over }), null);
  }
  assert.equal(lireReponse(null), null);
  assert.equal(lireReponse({ error: 'Point du jour indisponible' }), null);
});
