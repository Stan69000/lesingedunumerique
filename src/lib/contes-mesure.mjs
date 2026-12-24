/**
 * Jusqu'où un conte est lu, sans rien savoir de qui lit. Une page compte après
 * deux secondes à l'écran : feuilleter vite ou aller droit à la fin ne vaut pas
 * une lecture. Rien n'est gardé dans le navigateur pour cette mesure.
 */
export const DELAI_PAGE_MS = 2000;
const PALIERS = [['p25', 0.25], ['p50', 0.5], ['p75', 0.75]];

/** `depart` : page où la lecture reprend. Ce qui précède a déjà été compté la fois d'avant. */
export function creerSuivi(total, envoyer, depart = 0) {
  const vues = new Set();
  const faits = new Set();
  let affichees = [];
  let commence = false;
  let minuteur;

  const etape = (e, signaler) => {
    if (faits.has(e)) return;
    faits.add(e);
    if (signaler) envoyer(e);
  };
  const ajouter = (pages, signaler = true) => {
    pages.forEach((p) => vues.add(p));
    const part = vues.size / total;
    for (const [e, seuil] of PALIERS) if (part >= seuil) etape(e, signaler);
    if (vues.has(total - 1) && part >= 0.9) etape('fin', signaler);
  };

  if (depart > 0) {
    etape('lecture', false);
    ajouter(Array.from({ length: depart + 1 }, (_, i) => i), false);
  }

  return {
    voir(pages) {
      affichees = pages;
      clearTimeout(minuteur);
      if (commence) minuteur = setTimeout(() => ajouter(pages), DELAI_PAGE_MS);
    },
    /** Première page tournée : ouvrir la page du site ne suffit pas. */
    commencer() {
      if (commence) return;
      commence = true;
      etape('lecture', true);
      ajouter(affichees);
    },
    recommencer() {
      clearTimeout(minuteur);
      vues.clear();
      faits.clear();
      affichees = [];
      commence = false;
    },
  };
}
