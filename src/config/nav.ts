import { AVENT_HREF, aventEnAvant } from './avent';
import { inscriptionsOuvertes } from './newsletter';
import { chansons } from '../lib/ondes';

export interface NavItem {
  href: string;
  label: string;
  matchPrefix?: boolean;
  /** Autres rubriques rangées sous cette entrée. */
  couvre?: string[];
  newTab?: boolean;
}

export interface NavGroup { label: string; items: NavItem[] }

export const navGroups: NavGroup[] = [
  { label: 'Comprendre', items: [
    { href: '/blog/', label: 'Articles et guides', matchPrefix: true },
    { href: '/bd/', label: 'BD d’Octet', matchPrefix: true },
    { href: '/a-ecouter/', label: 'À écouter', matchPrefix: true, couvre: ['/podcast/', '/chansons/'] },
    { href: '/livres/', label: 'Les livres d’Octet', matchPrefix: true, couvre: ['/blog/les-aventures-d-octet-commencent-ici-decouvrez-le-cadeau-impossible/'] },
    { href: '/bd/mangas/', label: 'Mangas du Singe', matchPrefix: true },
    { href: '/lexique/', label: 'Lexique d’Octet' },
  ] },
  { label: 'S’informer', items: [
    { href: '/veille/', label: 'Alertes arnaques', matchPrefix: true },
    { href: '/numeros-utiles/', label: 'Numéros utiles' },
    { href: '/mes-donnees-ont-fuite/', label: 'Mes données ont fuité' },
    { href: '/suis-je-a-jour/', label: 'Suis-je à jour ?' },
    { href: 'https://lesignalclair.fr/', label: 'Le Signal Clair', newTab: true },
  ] },
  { label: 'Expérimenter', items: [
    { href: '/sensibilisation/jeux/', label: 'La salle de jeux d’Octet', matchPrefix: true },
    { href: '/atelier/', label: 'Jouer en groupe', matchPrefix: true },
    { href: '/banane/', label: 'Banané ! Le réflexe verrouillage' },
    { href: '/outils/boussole/', label: 'La Boussole d’Octet' },
    { href: '/outils/atelier/', label: 'Automatiser ses tâches', matchPrefix: true },
    { href: '/outils/rgaa-audit/', label: 'RGAA Audit', matchPrefix: true },
    { href: '/outils/astro-a11y/', label: 'astro-a11y' },
    { href: '/outils/regard-octet/', label: 'Le Regard d’Octet', matchPrefix: true },
    { href: '/outils/', label: 'Voir tous nos outils' },
  ] },
  { label: 'L’Exploratoire', items: [
    { href: '/ressources/', label: 'Découvrir les ressources' },
    { href: '/ressources/proposer/', label: 'Proposer une ressource' },
    { href: '/ressources/charte/', label: 'Notre charte de sélection' },
  ] },
  { label: 'L’association', items: [
    { href: '/asso/', label: 'Qui sommes-nous ?' },
    { href: '/don/', label: 'Faire un don' },
    { href: '/contact/', label: 'Contact' },
    ...(inscriptionsOuvertes ? [{ href: '/newsletter/', label: 'La Lettre d’Octet', matchPrefix: true }] : []),
  ] },
];

export const mainNav = navGroups.flatMap(group => group.items);
export const navCta: NavItem = { href: '/adhesion/', label: 'Rejoindre' };
export const footerNav: NavItem[] = [
  ...mainNav, navCta,
  { href: '/podcast/', label: 'Podcast d’Octet', matchPrefix: true },
  ...(chansons.length ? [{ href: '/chansons/', label: 'Chansons d’Octet', matchPrefix: true }] : []),
  ...(aventEnAvant() ? [{ href: AVENT_HREF, label: 'Calendrier de l’Avent', newTab: true }] : []),
  { href: '/presse/', label: 'Presse et partenaires' },
  { href: '/flux/', label: 'Flux RSS' },
  { href: '/plan-du-site/', label: 'Plan du site' },
  { href: '/mentions-legales/', label: 'Mentions légales' },
  { href: '/statistiques/', label: 'Mesure d’audience' },
];

export const linkAttrs = (item: NavItem) =>
  item.newTab ? { target: '_blank', rel: 'noopener', 'aria-label': `${item.label} (nouvel onglet)` } : {};

const normalize = (path: string) => (path.length > 1 ? path.replace(/\/+$/, '') : path);

export const ariaCurrent = (item: NavItem, currentPath: string): 'page' | undefined => {
  const path = normalize(currentPath);
  const href = normalize(item.href);
  const dans = (base: string) => path === base || path.startsWith(`${base}/`);
  const isCurrent = (item.matchPrefix ? dans(href) : path === href) || Boolean(item.couvre?.some((autre) => dans(normalize(autre))));
  return isCurrent ? 'page' : undefined;
};
