import test from 'node:test';
import assert from 'node:assert/strict';
import { parsePointDuJour } from '../src/lib/point-du-jour.mjs';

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
