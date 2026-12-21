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
