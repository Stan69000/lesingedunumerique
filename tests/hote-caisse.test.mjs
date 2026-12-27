import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CAISSE, hoteCaisse } from '../src/lib/hote-caisse.mjs';
import { cleSauvegarde, repondre, SAUVEGARDE_MAX } from '../src/lib/hote-jeu.mjs';

const CLE = cleSauvegarde(CAISSE);
const memoire = () => {
  const d = new Map();
  return { getItem: (k) => d.get(k) ?? null, setItem: (k, v) => d.set(k, String(v)), removeItem: (k) => d.delete(k), d };
};
// Un navigateur : un localStorage commun, un sessionStorage par onglet.
const navigateur = () => {
  const local = memoire();
  const onglets = [];
  return {
    local,
    onglet() {
      const session = memoire();
      const hote = hoteCaisse({ session: () => session, local: () => local });
      const o = {
        session, hote,
        demander(op, data) {
          const avant = local.d.get(CLE);
          const r = repondre({ source: 'lsdn-game', slug: CAISSE, kind: 'host', id: '1', op, data }, { slug: CAISSE, stockage: hote.stockage });
          if (local.d.get(CLE) !== avant) for (const autre of onglets) if (autre !== o) autre.hote.autreOnglet(CLE, CLE);
          return r;
        },
        sauver: (partie) => o.demander('storage.save', { data: partie }),
        reprendre: () => o.demander('storage.restore').result?.data ?? null,
      };
      onglets.push(o);
      return o;
    },
  };
};
const message = (kind, plus = {}) => ({ source: 'lsdn-game', slug: CAISSE, kind, ...plus });

test('adulte : la partie survit à la fermeture de l’onglet ; enfant : elle reste dans l’onglet', () => {
  const nav = navigateur();
  const a = nav.onglet();
  assert.equal(a.sauver({ mode: 'regular', rev: 3 }).ok, true);
  assert.deepEqual(nav.onglet().reprendre(), { mode: 'regular', rev: 3 });

  const b = nav.onglet();
  b.sauver({ mode: 'child', rev: 1 });
  assert.deepEqual(b.reprendre(), { mode: 'child', rev: 1 });
  assert.equal(nav.onglet().reprendre(), null);
  assert.equal(nav.local.d.size, 0);
});

test('une nouvelle partie remplace la précédente, effacer retire tout', () => {
  const nav = navigateur();
  const a = nav.onglet();
  a.sauver({ mode: 'child' });
  a.sauver({ mode: 'expert' });
  assert.equal(a.session.d.size, 0);
  assert.deepEqual(a.reprendre(), { mode: 'expert' });
  a.demander('storage.clear');
  assert.equal(a.reprendre(), null);
});

test('onglets concurrents : le dernier garde sa partie, l’ancien est prévenu au lieu de l’écraser', () => {
  const nav = navigateur();
  const a = nav.onglet();
  const b = nav.onglet();
  a.sauver({ mode: 'regular', de: 'a' });
  assert.equal(b.sauver({ mode: 'expert', de: 'b' }).ok, true);
  const refus = a.sauver({ mode: 'regular', de: 'a', rev: 2 });
  assert.equal(refus.ok, false);
  assert.match(refus.error, /autre onglet/);
  assert.deepEqual(nav.onglet().reprendre(), { mode: 'expert', de: 'b' });
  // Recharger le jeu dans l'ancien onglet repart de la partie enregistrée.
  a.hote.lire(message('caisse-accueil'));
  assert.equal(a.sauver({ mode: 'expert', de: 'a' }).ok, true);
});

test('un enfant qui joue n’efface pas la partie commencée ensuite dans un autre onglet', () => {
  const nav = navigateur();
  const enfant = nav.onglet();
  enfant.sauver({ mode: 'child', rev: 1 });
  nav.onglet().sauver({ mode: 'beginner' });
  enfant.sauver({ mode: 'child', rev: 2 });
  assert.deepEqual(nav.onglet().reprendre(), { mode: 'beginner' });
});

test('stockage refusé, partie trop lourde ou mode inconnu : le jeu reçoit un refus', () => {
  const interdit = () => { throw new Error('SecurityError'); };
  const { stockage } = hoteCaisse({ session: interdit, local: interdit });
  for (const op of ['storage.save', 'storage.restore', 'storage.clear']) {
    const r = repondre({ source: 'lsdn-game', kind: 'host', id: '1', op, data: { data: { mode: 'regular' } } }, { slug: CAISSE, stockage });
    assert.equal(r.ok, false, op);
  }
  const nav = navigateur();
  const a = nav.onglet();
  assert.equal(a.sauver({ mode: 'expert', log: 'x'.repeat(SAUVEGARDE_MAX) }).ok, false);
  assert.equal(a.sauver({ mode: 'autre' }).ok, false);
  assert.equal(a.sauver(null).ok, false);
  assert.equal(nav.local.d.size + a.session.d.size, 0);
});

test('accord : fermé au départ, ouvert seulement par un adulte qui accepte, refermé au rechargement', () => {
  const { hote } = navigateur().onglet();
  const etat = () => [hote.adulte, hote.partage];
  assert.deepEqual(etat(), [false, false]);
  assert.equal(hote.lire(message('caisse-mode', { child: false, share: false })), 'mode');
  assert.deepEqual(etat(), [true, false]);
  hote.lire(message('caisse-mode', { child: false, share: true }));
  assert.deepEqual(etat(), [true, true]);
  hote.lire(message('caisse-accueil'));
  assert.deepEqual(etat(), [false, false]);
  for (const plus of [{ child: true, share: true }, { share: true }, { child: 'false', share: true }]) {
    hote.lire(message('caisse-mode', plus));
    assert.deepEqual(etat(), [false, false], JSON.stringify(plus));
  }
});

test('messages d’un autre jeu ou hors protocole : sans effet', () => {
  const { hote } = navigateur().onglet();
  const ouvrir = message('caisse-mode', { child: false, share: true });
  for (const m of [null, 'x', { ...ouvrir, slug: 'les-deux-cotes-du-clic' }, { ...ouvrir, source: 'autre' }, { ...ouvrir, kind: 'host' }]) {
    assert.equal(hote.lire(m), null);
  }
  assert.equal(hote.partage, false);
});
