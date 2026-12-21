import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bonjour, cleSauvegarde, repondre, SAUVEGARDE_MAX } from '../src/lib/hote-jeu.mjs';

const stockage = () => {
  const d = new Map();
  return { getItem: (k) => d.get(k) ?? null, setItem: (k, v) => d.set(k, String(v)), removeItem: (k) => d.delete(k), d };
};
const demande = (op, data, id = '1') => ({ source: 'lsdn-game', slug: 'x', kind: 'host', id, op, data });

test('la fiche annonce la sauvegarde, et seulement elle', () => {
  assert.deepEqual(bonjour(), { source: 'lsdn-host', kind: 'hello', role: 'fiche', capabilities: ['storage'] });
  const r = repondre(demande('hello'), { slug: 'jeu', stockage: stockage() });
  assert.deepEqual(r.result.capabilities, ['storage']);
});

test('sauvegarder, reprendre, effacer : une clé par jeu', () => {
  const s = stockage();
  const ctx = { slug: 'les-deux-cotes-du-clic', stockage: s };
  assert.equal(repondre(demande('storage.restore'), ctx).result.data, null);
  assert.equal(repondre(demande('storage.save', { data: { current: 'email', log: ['sms', 'open'] } }), ctx).ok, true);
  assert.deepEqual([...s.d.keys()], [cleSauvegarde('les-deux-cotes-du-clic')]);
  assert.deepEqual(repondre(demande('storage.restore', null, '2'), ctx), { source: 'lsdn-host', kind: 'reply', id: '2', ok: true, result: { data: { current: 'email', log: ['sms', 'open'] } } });
  repondre(demande('storage.clear'), ctx);
  assert.equal(repondre(demande('storage.restore'), ctx).result.data, null);
  assert.equal(repondre(demande('storage.restore'), { slug: 'autre', stockage: s }).result.data, null);
});

test('sauvegarde trop lourde refusée, sans rien écrire', () => {
  const s = stockage();
  const r = repondre(demande('storage.save', { data: 'x'.repeat(SAUVEGARDE_MAX) }), { slug: 'j', stockage: s });
  assert.equal(r.ok, false);
  assert.equal(s.d.size, 0);
});

test('stockage indisponible (navigation privée stricte) : refus propre, le jeu garde sa mémoire', () => {
  const plein = { getItem: () => null, setItem: () => { throw new Error('QuotaExceededError'); }, removeItem: () => {} };
  const r = repondre(demande('storage.save', { data: 1 }), { slug: 'j', stockage: plein });
  assert.equal(r.ok, false);
});

test('rien d’autre ne passe : Live, opérations inconnues, messages hors protocole', () => {
  const ctx = { slug: 'j', stockage: stockage() };
  for (const op of ['live.room', 'live.open', 'live.remote', '__proto__', 'constructor']) {
    const r = repondre(demande(op), ctx);
    assert.equal(r.ok, false, op);
  }
  assert.equal(repondre({ source: 'lsdn-game', v: 2, event: { type: 'game_view' } }, ctx), null);
  assert.equal(repondre({ ...demande('hello'), source: 'autre' }, ctx), null);
  assert.equal(repondre({ ...demande('hello'), id: 'x'.repeat(21) }, ctx), null);
  assert.equal(repondre(null, ctx), null);
});
