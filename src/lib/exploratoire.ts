import data from '../data/exploratoire.json';

/**
 * L'Exploratoire d'Octet. Le catalogue est écrit par l'admin
 * (core/lsdn/exploratoire-repo.ts) : seules les ressources publiées y figurent,
 * avec leurs champs publics. Rien d'autre (contributeurs, contrôles,
 * commentaires internes) n'arrive dans ce dépôt.
 */

export interface Resource {
  slug: string;
  title: string;
  url: string;
  author: string;
  organization: string;
  description: string;
  interest: string;
  audience: string[];
  theme: string;
  subtheme: string;
  format: string;
  access: string;
  accessDetails: string;
  license: string;
  language: string;
  origin: 'externe' | 'interne';
  checkedAt: string;
  publishedAt: string;
}

export interface Taxonomies { themes: string[]; formats: string[]; audiences: string[]; access: string[] }

/** Listes par défaut, identiques à celles de l'admin, tant que le catalogue n'en porte pas. */
const DEFAULT_TAXONOMIES: Taxonomies = {
  themes: ['Autonomie numérique', 'Cybersécurité et arnaques', 'Données personnelles et vie privée', 'Intelligence artificielle', 'Démarches en ligne', 'Éducation aux médias et à l’information', 'Parentalité et numérique', 'Accessibilité et inclusion', 'Associations et numérique', 'Matériel et logiciels', 'Autre'],
  formats: ['Test interactif', 'Jeu', 'Guide', 'Fiche pratique', 'Vidéo', 'Podcast', 'Bande dessinée', 'Cours ou parcours', 'Outil', 'Article', 'Autre'],
  audiences: ['Grand public', 'Seniors', 'Jeunes', 'Parents', 'Enseignants et formateurs', 'Aidants et médiateurs numériques', 'Associations'],
  access: ['Gratuit', 'Gratuit avec inscription', 'Gratuit avec contenus payants', 'Payant'],
};

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** Garde-fou : une fiche incomplète ou un lien non HTTPS n'est jamais rendu. */
export function isPublishable(r: Partial<Resource>): r is Resource {
  return typeof r.slug === 'string' && SLUG.test(r.slug)
    && typeof r.url === 'string' && /^https:\/\/[^\s]+$/.test(r.url)
    && Boolean(r.title && r.description && r.interest && r.theme && r.format && r.access && r.license && r.checkedAt)
    && Boolean(r.author || r.organization)
    && Array.isArray(r.audience);
}

export function parseCatalog(raw: unknown): { resources: Resource[]; taxonomies: Taxonomies } {
  // Ancienne forme (tableau) acceptée tant que l'admin n'a rien publié.
  const obj = Array.isArray(raw) ? { resources: raw } : (raw ?? {}) as { resources?: unknown; taxonomies?: Partial<Taxonomies> };
  const list = Array.isArray(obj.resources) ? obj.resources as Partial<Resource>[] : [];
  const taxonomies = { ...DEFAULT_TAXONOMIES, ...('taxonomies' in obj ? obj.taxonomies : {}) };
  return {
    resources: list.filter(isPublishable).sort((a, b) => a.title.localeCompare(b.title, 'fr')),
    taxonomies,
  };
}

const catalog = parseCatalog(data);
export const resources: Resource[] = catalog.resources;
export const taxonomies: Taxonomies = catalog.taxonomies;

export const originLabel = (r: Pick<Resource, 'origin'>) => (r.origin === 'interne' ? 'Création du Singe' : 'Ressource externe');
export const byline = (r: Pick<Resource, 'author' | 'organization'>) => [r.author, r.organization].filter(Boolean).join(' — ');

export function frDate(iso: string): string {
  return new Date(`${iso}T12:00:00Z`).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
}

/** Valeur de filtre stable dans l'URL (?theme=autonomie-numerique). */
export function cle(value: string): string {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[’']/g, '-').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}
