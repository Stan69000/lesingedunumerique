/**
 * Fiche de « 18 h 42 — La caisse fantôme » : deux règles que les autres jeux
 * n'ont pas (cf. hote-jeu.mjs pour le protocole commun).
 *
 * - Progression : en mode enfant elle reste dans l'onglet, sinon elle est
 *   gardée dans le navigateur. Une seule partie à la fois.
 * - Accord : le jeu annonce son mode. Tant que le joueur n'a pas accepté, la
 *   fiche ne relaie aucune statistique ; en mode enfant, elle ne propose ni
 *   avis ni lettre.
 *
 *   jeu → fiche  { source: 'lsdn-game', slug, kind: 'caisse-accueil' }
 *                { source: 'lsdn-game', slug, kind: 'caisse-mode', child, share }
 *                { source: 'lsdn-game', slug, kind: 'caisse-fin' }
 */

export const CAISSE = 'la-caisse-fantome';
const MODES = ['child', 'beginner', 'regular', 'expert'];

/** `session` et `local` sont des fonctions : le simple accès au stockage peut lever une erreur. */
export function hoteCaisse({ session, local }) {
  let adulte = false;
  let partage = false;
  // Cet onglet a déjà écrit ; un autre onglet a changé la partie depuis.
  let ecrit = false;
  let remplace = false;

  const fermer = () => { adulte = false; partage = false; };

  const stockage = {
    getItem: (cle) => session().getItem(cle) ?? local().getItem(cle),
    setItem(cle, texte) {
      const mode = JSON.parse(texte)?.mode;
      if (!MODES.includes(mode)) throw new Error('Mode inconnu.');
      if (remplace) throw new Error('Partie ouverte dans un autre onglet.');
      if (mode === 'child') {
        // La partie adulte n'est remplacée qu'au départ : ensuite, un autre
        // onglet peut en avoir commencé une nouvelle.
        const nouvelle = session().getItem(cle) === null;
        session().setItem(cle, texte);
        if (nouvelle) local().removeItem(cle);
      } else {
        local().setItem(cle, texte);
        session().removeItem(cle);
        ecrit = true;
      }
    },
    removeItem(cle) {
      session().removeItem(cle);
      local().removeItem(cle);
    },
  };

  return {
    stockage,
    get adulte() { return adulte; },
    get partage() { return partage; },
    /** Événement `storage` : un autre onglet a remplacé ou effacé la partie. */
    autreOnglet(cleModifiee, cle) {
      if (ecrit && (cleModifiee === cle || cleModifiee === null)) remplace = true;
    },
    /** Rend 'accueil', 'mode' ou 'fin' si le message concerne la fiche, sinon null. */
    lire(message) {
      const d = message;
      if (!d || typeof d !== 'object' || d.source !== 'lsdn-game' || d.slug !== CAISSE) return null;
      if (d.kind === 'caisse-accueil') {
        fermer();
        ecrit = remplace = false;
        return 'accueil';
      }
      if (d.kind === 'caisse-mode') {
        adulte = d.child === false;
        partage = adulte && d.share === true;
        return 'mode';
      }
      return d.kind === 'caisse-fin' ? 'fin' : null;
    },
  };
}
