/**
 * Page hôte d'un jeu (fiche du site) : le jeu, en bac à sable sur l'admin,
 * n'a pas de stockage durable. Il demande à la fiche de garder sa progression
 * le temps de l'onglet ; la fiche répond, et rien d'autre ne passe.
 *
 * Protocole (cf. core/games/runtime.ts côté admin) :
 *   jeu → fiche  { source: 'lsdn-game', kind: 'host', id, op, data }
 *   fiche → jeu  { source: 'lsdn-host', kind: 'reply', id, ok, result | error }
 *                { source: 'lsdn-host', kind: 'hello', role, capabilities }
 */

export const SAUVEGARDE_MAX = 32_000;
export const CAPACITES = ['storage'];

/** Clé de sauvegarde d'un jeu dans le stockage de l'onglet. */
export const cleSauvegarde = (slug) => `lsdn-save-${slug}`;

/**
 * Répond à une demande du jeu. `stockage` : sessionStorage (ou équivalent).
 * Rend le message de réponse, ou null si le message n'est pas une demande.
 */
export function repondre(message, { slug, stockage }) {
  const d = message;
  if (!d || typeof d !== 'object' || d.source !== 'lsdn-game' || d.kind !== 'host') return null;
  if (typeof d.id !== 'string' || d.id.length > 20 || typeof d.op !== 'string') return null;
  const cle = cleSauvegarde(slug);
  try {
    let result;
    switch (d.op) {
      case 'hello':
        result = { role: 'fiche', capabilities: CAPACITES };
        break;
      case 'storage.save': {
        const texte = JSON.stringify(d.data && typeof d.data === 'object' && 'data' in d.data ? d.data.data : null);
        if (texte === undefined || texte.length > SAUVEGARDE_MAX) throw new Error('Sauvegarde trop volumineuse.');
        stockage.setItem(cle, texte);
        result = { ok: true };
        break;
      }
      case 'storage.restore': {
        const texte = stockage.getItem(cle);
        result = { data: texte ? JSON.parse(texte) : null };
        break;
      }
      case 'storage.clear':
        stockage.removeItem(cle);
        result = { ok: true };
        break;
      default:
        throw new Error('Action indisponible sur cette page.');
    }
    return { source: 'lsdn-host', kind: 'reply', id: d.id, ok: true, result };
  } catch (erreur) {
    return { source: 'lsdn-host', kind: 'reply', id: d.id, ok: false, error: erreur instanceof Error ? erreur.message : 'Refusé.' };
  }
}

export const bonjour = () => ({ source: 'lsdn-host', kind: 'hello', role: 'fiche', capabilities: CAPACITES });
