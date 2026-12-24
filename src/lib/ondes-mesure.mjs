/**
 * Mesure d'une écoute, à partir des secondes vraiment entendues : avancer le
 * curseur ne compte pas. Chaque étape part une seule fois par titre et par
 * onglet ; rejouer un titre fini (ou en boucle) compte une « reecoute » par
 * passage, sans relancer les paliers.
 */

export const PALIERS = [25, 50, 75, 90];
/** Écart maximal entre deux relevés pour y voir une lecture continue (vitesse double comprise). */
const SAUT = 2;

export function creerMesure(duree, emettre, etat = null) {
  const total = Math.max(1, Math.floor(duree));
  const envoyes = new Set(etat?.e ?? []);
  const entendues = new Set();
  for (const [a, b] of etat?.r ?? []) for (let s = a; s <= b && s < total; s++) entendues.add(s);
  let derniere = null;
  let repasse = Boolean(etat?.f) && 'attente';
  let passage = 0;

  const envoyer = (evenement) => {
    if (envoyes.has(evenement)) return;
    envoyes.add(evenement);
    emettre(evenement);
  };

  return {
    /** Le son sort vraiment (événement « playing »). */
    lecture(position) {
      derniere = position;
      envoyer('lecture');
    },
    /** La position a changé sans être écoutée. */
    deplacement(position) {
      derniere = position;
    },
    /** Relevé régulier pendant la lecture. */
    avance(position) {
      const depart = derniere;
      derniere = position;
      if (depart === null || position <= depart || position - depart > SAUT) return;
      if (repasse) {
        // Deuxième passage : compté après dix secondes entendues, une fois par passage.
        passage += position - depart;
        if (repasse === 'attente' && passage >= Math.min(10, total)) {
          repasse = 'comptee';
          emettre('reecoute');
        }
        return;
      }
      for (let s = Math.floor(depart); s <= Math.floor(position) && s < total; s++) entendues.add(s);
      if (entendues.size >= Math.min(10, total)) envoyer('s10');
      const part = (entendues.size / total) * 100;
      for (const p of PALIERS) if (part >= p) envoyer(`p${p}`);
    },
    /** Fin du fichier : « fin » seulement si presque tout a été entendu. */
    fin() {
      if (repasse || entendues.size / total >= 0.9) {
        if (!repasse) envoyer('fin');
        repasse = 'attente';
        passage = 0;
      }
      derniere = null;
    },
    /** Résumé pour le stockage de session : étapes envoyées et plages entendues. */
    etat() {
      const r = [];
      for (const s of [...entendues].sort((a, b) => a - b)) {
        const d = r[r.length - 1];
        if (d && s === d[1] + 1) d[1] = s;
        else r.push([s, s]);
      }
      return { e: [...envoyes], r, f: Boolean(repasse) };
    },
  };
}
