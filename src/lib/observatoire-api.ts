/**
 * Adresses publiques de l'admin (admin.stan-bouchet.fr) utilisées par les
 * pages de l'observatoire : mode atelier et déclaration d'ateliers. En
 * développement, PUBLIC_LSDN_ADMIN_URL permet de viser une admin locale.
 */
export const ADMIN_URL: string = import.meta.env.DEV
  ? (import.meta.env.PUBLIC_LSDN_ADMIN_URL ?? 'http://localhost:3000')
  : 'https://admin.stan-bouchet.fr';

export const API_ATELIER_SESSION = `${ADMIN_URL}/api/public/lsdn/atelier-session`;
export const API_DECLARATION_ATELIER = `${ADMIN_URL}/api/public/lsdn/ateliers`;

/** Page de vote d'Octet Live, sur les téléphones des participants. */
export const lienVoteLive = (code: string) => `${ADMIN_URL}/octet-live/participer/#${code}`;

/**
 * Atelier connecté en cours : les téléphones votent sur la page Octet Live au
 * lieu de jouer chacun de leur côté. En cas de doute, la fiche du jeu.
 */
export const salleLive = async (code: string) => {
  try {
    const signal = 'timeout' in AbortSignal ? AbortSignal.timeout(4000) : undefined;
    const r = await fetch(`${ADMIN_URL}/octet-live/api/salle/${code}`, { signal, cache: 'no-store' });
    return r.ok && (await r.json() as { live?: boolean }).live === true;
  } catch {
    return false;
  }
};
