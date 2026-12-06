import { AVENT_HREF, aventEnAvant } from './avent';

export interface NavItem {
  href: string;
  label: string;
  matchPrefix?: boolean;
  newTab?: boolean;
}

export const mainNav: NavItem[] = [
  { href: '/blog/', label: 'Articles et guides', matchPrefix: true },
  { href: '/bd/', label: 'BD', matchPrefix: true },
  { href: '/veille/', label: 'Alertes arnaques', matchPrefix: true },
  { href: '/sensibilisation/', label: 'Jeux', matchPrefix: true },
  { href: '/lexique/', label: 'Lexique' },
  { href: '/outils/', label: 'Nos outils', matchPrefix: true },
  { href: '/asso/', label: 'L’association' },
  { href: '/contact/', label: 'Contact' },
  ...(aventEnAvant() ? [{ href: AVENT_HREF, label: 'Calendrier de l’Avent', newTab: true }] : []),
];

export const navCta: NavItem = { href: '/adhesion/', label: 'Rejoindre' };

export const footerNav: NavItem[] = [
  ...mainNav,
  navCta,
  { href: '/outils/boussole/', label: 'La Boussole d’Octet' },
  { href: '/outils/regard-octet/', label: 'Le Regard d’Octet' },
  { href: '/flux/', label: 'Flux RSS' },
  { href: '/plan-du-site/', label: 'Plan du site' },
  { href: '/mentions-legales/', label: 'Mentions légales' },
];

export const linkAttrs = (item: NavItem) =>
  item.newTab ? { target: '_blank', rel: 'noopener', 'aria-label': `${item.label} (nouvel onglet)` } : {};

const normalize = (path: string) => (path.length > 1 ? path.replace(/\/+$/, '') : path);

export const ariaCurrent = (item: NavItem, currentPath: string): 'page' | undefined => {
  const path = normalize(currentPath);
  const href = normalize(item.href);
  const isCurrent = item.matchPrefix
    ? path === href || path.startsWith(`${href}/`)
    : path === href;
  return isCurrent ? 'page' : undefined;
};
