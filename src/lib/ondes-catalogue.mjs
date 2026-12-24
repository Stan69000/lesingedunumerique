/** Recherche, filtres, tri et pagination du catalogue audio, sans accès au DOM. */

export const PAR_PAGE = 12;
export const TRIS = ['selection', 'nouveaute', 'duree', 'titre'];
export const FILTRES = ['type', 'public', 'theme', 'format'];

/** Minuscules, sans accents ni apostrophes : « lécole », « l’école » et « l ecole » se retrouvent. */
export function normaliser(texte) {
  return String(texte).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/œ/g, 'oe').replace(/[^a-z0-9]+/g, ' ').trim();
}

export function correspond(recherche, texte) {
  const cible = normaliser(texte);
  const colle = cible.replaceAll(' ', '');
  return normaliser(recherche).split(' ').filter(Boolean).every((mot) => cible.includes(mot) || colle.includes(mot));
}

/** État lu dans l'adresse ; une valeur inconnue est ignorée. */
export function lireEtat(recherche, connus = {}) {
  const p = new URLSearchParams(recherche);
  const etat = { q: (p.get('q') ?? '').slice(0, 80), tri: TRIS.includes(p.get('tri')) ? p.get('tri') : 'selection' };
  for (const f of FILTRES) {
    const v = p.get(f) ?? '';
    etat[f] = !connus[f] || connus[f].includes(v) ? v : '';
  }
  const page = Number(p.get('page'));
  etat.page = Number.isInteger(page) && page > 0 && page < 1000 ? page : 1;
  return etat;
}

export function ecrireEtat(etat) {
  const p = new URLSearchParams();
  if (etat.q.trim()) p.set('q', etat.q.trim());
  for (const f of FILTRES) if (etat[f]) p.set(f, etat[f]);
  if (etat.tri !== 'selection') p.set('tri', etat.tri);
  if (etat.page > 1) p.set('page', String(etat.page));
  const s = p.toString();
  return s ? `?${s}` : '';
}

const alphabet = new Intl.Collator('fr', { sensitivity: 'base', numeric: true });
const COMPARER = {
  selection: (a, b) => a.ordre - b.ordre,
  nouveaute: (a, b) => b.date - a.date,
  duree: (a, b) => a.duree - b.duree,
  titre: (a, b) => alphabet.compare(a.titre, b.titre),
};

/** Titres retenus, dans l'ordre ; à égalité, l'ordre de la sélection puis l'identifiant départagent. */
export function choisir(titres, etat) {
  return titres
    .filter((t) => (!etat.type || t.type === etat.type)
      && (!etat.public || t.publics.includes(etat.public))
      && (!etat.theme || t.themes.includes(etat.theme))
      && (!etat.format || t.format === etat.format)
      && correspond(etat.q, t.recherche))
    .sort((a, b) => COMPARER[etat.tri](a, b) || a.ordre - b.ordre || (a.id < b.id ? -1 : 1));
}

export const estFiltre = (etat) => Boolean(etat.q.trim() || FILTRES.some((f) => etat[f]));
export const nombrePages = (n) => Math.max(1, Math.ceil(n / PAR_PAGE));
