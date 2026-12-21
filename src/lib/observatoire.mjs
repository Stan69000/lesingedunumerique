// Logique pure de l'observatoire (mesure d'audience, relais des jeux, mode
// atelier), partagée par les scripts du navigateur et par les tests.
// Méthode : docs/OBSERVATOIRE.md dans le dépôt de l'admin.

/** Durée d'inactivité au-delà de laquelle une visite n'est plus attribuée. */
export const DUREE_VISITE_MS = 30 * 60 * 1000;

/** Clé de sessionStorage qui retient la provenance de la visite (onglet courant). */
export const CLE_VISITE = 'lsdn-visite';

/** Clé de localStorage qui exclut ce navigateur des statistiques. */
export const CLE_EXCLUSION = 'lsdn-no-stats';

const HOTES_DU_SITE = /^(www\.)?lesingedunumerique\.fr$/;

/** Jour de Paris (YYYY-MM-DD) d'un instant, quel que soit le fuseau du navigateur. */
export function jourParis(ms) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Paris',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date(ms));
  const v = (type) => parts.find((p) => p.type === type)?.value ?? '';
  return `${v('year')}-${v('month')}-${v('day')}`;
}

/** utm_source ramené aux caractères que l'admin retient. */
export function normaliserUtm(utm) {
  if (typeof utm !== 'string') return '';
  return utm.trim().toLowerCase().replace(/[^a-z0-9._-]/g, '').slice(0, 60);
}

/** Hôte d'un référent (jamais le chemin ni les paramètres), ou '' si illisible. */
export function hoteDuReferent(referrer) {
  if (typeof referrer !== 'string' || !referrer) return '';
  try {
    const hote = new URL(referrer).hostname.toLowerCase();
    return /^[a-z0-9.-]{1,110}$/.test(hote) ? hote : '';
  } catch {
    return '';
  }
}

/**
 * Provenance d'une page d'entrée : « u:<utm> » ou « h:<hôte> » si la page
 * arrive de l'extérieur, null sinon (référent interne, vide ou accès direct).
 * `hoteCourant` compte comme interne (préproduction, poste local).
 */
export function provenanceEntree({ referrer, utm, hoteCourant = '' }) {
  const u = normaliserUtm(utm);
  if (u) return `u:${u}`;
  const hote = hoteDuReferent(referrer);
  if (!hote || HOTES_DU_SITE.test(hote) || hote === String(hoteCourant).toLowerCase()) return null;
  return `h:${hote}`;
}

const FORMAT_PROVENANCE = /^(u:[a-z0-9._-]{1,60}|h:[a-z0-9.-]{1,110})$/;

/** Visite retenue lue depuis le stockage (texte JSON), ou null si absente ou abîmée. */
export function lireVisite(brut) {
  if (typeof brut !== 'string' || !brut) return null;
  try {
    const v = JSON.parse(brut);
    if (!v || typeof v !== 'object') return null;
    if (typeof v.a !== 'string' || !FORMAT_PROVENANCE.test(v.a)) return null;
    if (typeof v.t !== 'number' || !Number.isFinite(v.t)) return null;
    if (typeof v.d !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v.d)) return null;
    return { a: v.a, t: v.t, d: v.d };
  } catch {
    return null;
  }
}

/**
 * Décide de la provenance à envoyer pour la page vue.
 *
 * - Entrée (référent externe ou utm) : on retient la provenance.
 * - Page suivante (référent interne ou vide) : on prolonge la visite retenue
 *   si elle a moins de 30 min d'inactivité et date du même jour de Paris,
 *   sinon on l'oublie.
 * - Accès direct sans visite retenue : rien (« direct » n'est jamais retenu).
 *
 * Retourne `{ a, visite }` : `a` à envoyer (ou null), `visite` à écrire dans
 * le stockage (null = supprimer la clé).
 */
export function attribuer({ referrer, utm, hoteCourant = '', stocke = null, maintenant = Date.now() }) {
  const jour = jourParis(maintenant);
  const entree = provenanceEntree({ referrer, utm, hoteCourant });
  if (entree) return { a: entree, visite: { a: entree, t: maintenant, d: jour } };

  const visite = lireVisite(stocke);
  if (!visite) return { a: null, visite: null };
  const age = maintenant - visite.t;
  // Une horloge qui recule d'une minute n'invalide pas la visite ; au-delà, si.
  if (age >= DUREE_VISITE_MS || age < -60_000 || visite.d !== jour) return { a: null, visite: null };
  return { a: visite.a, visite: { a: visite.a, t: maintenant, d: jour } };
}

// --- Mode atelier ----------------------------------------------------------

/** Code d'atelier normalisé (6 caractères A-Z0-9), ou null. */
export function codeAtelier(saisie) {
  if (typeof saisie !== 'string') return null;
  const code = saisie.trim().toUpperCase().replace(/[\s-]/g, '');
  return /^[A-Z0-9]{6}$/.test(code) ? code : null;
}

/**
 * Lien de reprise de l'animateur : la clé voyage après le « # », partie de
 * l'adresse que le navigateur n'envoie jamais au serveur ni aux autres sites.
 */
export function lienReprise(origine, code, cle) {
  return `${origine}/atelier/#reprise=${code}.${cle}`;
}

/** Lit un fragment « #reprise=CODE.CLE » ; null s'il est absent ou mal formé. */
export function lireReprise(fragment) {
  if (typeof fragment !== 'string') return null;
  const m = /^#?reprise=([A-Za-z0-9]{6})\.([A-Za-z0-9_-]{20,200})$/.exec(fragment.trim());
  if (!m) return null;
  const code = codeAtelier(m[1]);
  return code ? { code, cle: m[2] } : null;
}

/**
 * État d'une session vu par l'animateur : ouverte, terminée par lui, ou code
 * expiré. Dates en millisecondes ou en texte ISO.
 */
export function etatSession(synthese, maintenant = Date.now()) {
  if (synthese?.endedAt !== null && synthese?.endedAt !== undefined && synthese.endedAt !== '') return 'termine';
  const fin = new Date(synthese?.expiresAt ?? NaN).getTime();
  return Number.isFinite(fin) && fin <= maintenant ? 'expire' : 'ouvert';
}

/**
 * Contrôle du QR code reçu de l'admin avant affichage : un SVG simple, sans
 * script, sans gestionnaire d'événement ni contenu étranger.
 */
export function svgSur(svg) {
  if (typeof svg !== 'string') return false;
  const s = svg.trim();
  if (s.length > 200_000) return false;
  if (!/^<svg[\s>]/i.test(s) || !/<\/svg>$/i.test(s)) return false;
  if (/<script/i.test(s)) return false;
  if (/\son[a-z]+\s*=/i.test(s)) return false;
  if (/javascript:|<foreignObject|<iframe|<embed|<object|<image|<use\b|xlink:href|href\s*=/i.test(s)) return false;
  return true;
}

// --- Relais des événements des jeux ------------------------------------------

/**
 * Prépare un événement v2 reçu d'un jeu pour l'envoi à l'admin : vérifie sa
 * forme et complète la provenance, le code d'atelier et le contexte
 * d'intégration s'ils manquent. Null si le message n'est pas un événement v2.
 */
export function evenementARelayer(evenement, { src = null, ws = null } = {}) {
  if (!evenement || typeof evenement !== 'object' || Array.isArray(evenement)) return null;
  if (evenement.v !== 2 || typeof evenement.type !== 'string' || !evenement.type) return null;
  const sortie = { ...evenement };
  if (sortie.src === undefined && src) sortie.src = src;
  if (sortie.ws === undefined && ws) sortie.ws = ws;
  if (sortie.embed === undefined) sortie.embed = 'site';
  return sortie;
}

/** Laisse passer un battement de cœur au plus toutes les `intervalle` ms. */
export function limiteur(intervalle = 30_000) {
  let dernier = -Infinity;
  return (maintenant = Date.now()) => {
    if (maintenant - dernier < intervalle) return false;
    dernier = maintenant;
    return true;
  };
}

// --- Questions de fin de partie ----------------------------------------------

export const QUESTIONS_FIN = {
  learned: ['beaucoup', 'un_peu', 'deja', 'pas_compris', 'passe'],
  context: ['classe', 'maison', 'mediatheque', 'atelier', 'travail', 'autre', 'passe'],
};

/** Valeur `feedback_submit` d'une réponse, ou null si hors liste. */
export function valeurReponse(question, choix) {
  const choix_possibles = QUESTIONS_FIN[question];
  return choix_possibles && choix_possibles.includes(choix) ? `${question}:${choix}` : null;
}
