/**
 * « Se former avec Octet » : règles partagées entre la compilation et le
 * navigateur. Le bloc `formation` est écrit par l'admin
 * (core/lsdn/exploratoire-formation.ts) ; rien n'est deviné ici.
 */

/** Même ordre que dans l'admin. Un besoin inconnu d'ici est affiché à la suite. */
export const BESOINS = [
  'Repérer une arnaque',
  'Accompagner mon enfant',
  'En parler avec un ado',
  'Être plus à l’aise en ligne',
  'Comprendre l’intelligence artificielle',
  'Vérifier une info ou une image',
  'Réduire mon impact numérique',
  'Protéger les données au travail ou dans mon association',
];

/** Temps disponible, en minutes. 0 : sans limite. */
export const PLAFONDS = [5, 15, 30, 60, 0];

const ID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const JOUR = /^\d{4}-\d{2}-\d{2}$/;
const minutes = (v) => v === null || (Number.isInteger(v) && v > 0);

/** Garde-fou : un bloc incomplet est ignoré, la fiche reste une ressource ordinaire. */
export function formationValide(f) {
  return Boolean(f) && typeof f === 'object'
    && typeof f.id === 'string' && ID.test(f.id)
    && typeof f.kind === 'string' && f.kind !== ''
    && typeof f.need === 'string' && f.need !== ''
    && [f.durationMin, f.durationMax, f.stepMin, f.stepMax].every(minutes)
    && ['oui', 'non', 'inconnu'].includes(f.account)
    && ['oui', 'non', 'inconnu'].includes(f.certificate)
    && [f.enrollEnd, f.courseEnd].every((d) => d === '' || JOUR.test(d))
    && Array.isArray(f.related) && f.related.every((r) => typeof r === 'string');
}

/** Jour en cours à Paris, au format AAAA-MM-JJ. */
export function jourParis(date = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' }).format(date);
}

/** Les inscriptions restent ouvertes jusqu'au soir du jour de clôture, heure de Paris. */
export function inscriptionsOuvertes(cloture, date = new Date()) {
  return !cloture || jourParis(date) <= cloture;
}

function uneDuree(m) {
  if (m < 60) return `${m} minute${m > 1 ? 's' : ''}`;
  const h = Math.floor(m / 60);
  const reste = m % 60;
  return reste ? `${h} h ${String(reste).padStart(2, '0')}` : `${h} heure${h > 1 ? 's' : ''}`;
}

/** « 30 minutes », « 25 à 45 minutes », « 45 minutes à 2 heures ». Chaîne vide si rien n'est connu. */
export function dureeLisible(min, max) {
  const a = min ?? max;
  const b = max ?? min;
  if (a === null || a === undefined || b === null || b === undefined) return '';
  if (a === b) return uneDuree(a);
  if (b < 60) return `${a} à ${uneDuree(b)}`;
  if (a >= 60 && a % 60 === 0 && b % 60 === 0) return `${a / 60} à ${uneDuree(b)}`;
  return `${uneDuree(a)} à ${uneDuree(b)}`;
}

/** Au-delà de deux heures, on prévient que le parcours se suit en plusieurs fois. */
export const enPlusieursFois = (max) => typeof max === 'number' && max > 120;

/** Une durée inconnue n'apparaît qu'avec « sans limite ». */
export function tientDans(plafond, max) {
  if (!plafond) return true;
  return typeof max === 'number' && max <= plafond;
}

export const libellePlafond = (p) => (p ? uneDuree(p) : 'Sans limite');

/** Coups de cœur en tête, puis ordre alphabétique. */
export function trier(liste) {
  return [...liste].sort((a, b) => Number(b.formation.favorite) - Number(a.formation.favorite) || a.title.localeCompare(b.title, 'fr'));
}

/** Besoins réellement couverts, dans l'ordre de l'admin. */
export function besoinsCouverts(liste) {
  const presents = [...new Set(liste.map((r) => r.formation.need))];
  return [...BESOINS.filter((b) => presents.includes(b)), ...presents.filter((b) => !BESOINS.includes(b)).sort((a, b) => a.localeCompare(b, 'fr'))];
}

/** Deux ou trois autres formations : même besoin d'abord. */
export function autresFormations(liste, courante, combien = 3) {
  const autres = trier(liste.filter((r) => r.slug !== courante.slug));
  return [...autres.filter((r) => r.formation.need === courante.formation.need), ...autres.filter((r) => r.formation.need !== courante.formation.need)].slice(0, combien);
}

/** Une ressource liée est une adresse interne du site : « /chansons/mon-titre/ ». */
export const adresseInterne = (v) => /^\/[a-z0-9/-]*\/$/.test(v);
