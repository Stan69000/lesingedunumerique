import { lexiqueSegments } from './lexique-segments.mjs';

/** Espaces insécables du français : rien ne doit passer à la ligne avant « ? » ou après « « ». */
export const typographier = (texte) => texte
  .replace(/'/g, '’')
  .replace(/[ \u00a0\u202f]+([?!:;»])/g, '\u00a0$1')
  .replace(/«[ \u00a0\u202f]*/g, '«\u00a0');

export const ancre = (terme) => terme.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/**
 * Découpe un texte en morceaux, avec un lien au lexique sur la première
 * apparition de chaque mot. `vus` se partage entre les textes d'une même lecture.
 */
export function relier(texte, fiches, vus) {
  return lexiqueSegments(typographier(texte), fiches).map(({ text, terme }) => {
    if (!terme || vus.has(terme)) return { text };
    vus.add(terme);
    return { text, href: `/lexique/#${ancre(terme)}` };
  });
}

/** Le titre se lit en deux couleurs : sa fin est mise en avant. */
export function couperTitre(titre) {
  const mots = titre.trim().split(/\s+/);
  if (mots.length < 3) return [titre.trim(), ''];
  const n = Math.min(3, Math.floor(mots.length / 2));
  return [mots.slice(0, -n).join(' '), mots.slice(-n).join(' ')].map(typographier);
}

/** Minutes de lecture, à 200 mots par minute (120 pour un enfant). */
export function minutes(textes, junior = false) {
  return Math.max(1, Math.round(textes.join(' ').split(/\s+/).filter(Boolean).length / (junior ? 120 : 200)));
}

/** Ordre mélangé fixe : la première étape proposée n'est jamais la bonne. */
export const melange = (n) => [2, 4, 0, 3, 5, 1].filter((i) => i < n);
