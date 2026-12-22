/**
 * Côté navigateur : recherche et mesure de l'Exploratoire. Même discrétion
 * que la mesure d'audience : rien sans sendBeacon, rien pour un navigateur
 * exclu (lsdn-no-stats), rien depuis un navigateur piloté.
 */

export function normaliser(texte) {
  return String(texte).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

/** Tous les mots de la recherche doivent apparaître dans la fiche. */
export function correspond(recherche, texte) {
  const mots = normaliser(recherche).split(/\s+/).filter(Boolean);
  const cible = normaliser(texte);
  return mots.every((m) => cible.includes(m));
}

/** Recherche à mesurer : jamais une adresse, un numéro ou un lien, et quelques mots au plus. */
export function rechercheMesurable(q) {
  const t = String(q).trim();
  if (t.length < 3 || t.length > 40) return null;
  if (/@|\d{4,}|https?:|www\./i.test(t)) return null;
  if (t.split(/\s+/).length > 5) return null;
  return t;
}

export function envoyer(endpoint, corps, { exclu = false, hote = '', dev = false } = {}) {
  if (exclu || typeof navigator === 'undefined' || navigator.webdriver || !navigator.sendBeacon) return false;
  if (!dev && !/^(www\.)?lesingedunumerique\.fr$/.test(hote)) return false;
  return navigator.sendBeacon(endpoint, new Blob([JSON.stringify(corps)], { type: 'text/plain' }));
}
