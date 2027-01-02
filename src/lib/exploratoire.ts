import data from '../data/exploratoire.json';
import { formationValide, trier } from './formations.mjs';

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
  /** Présent seulement pour une formation (« Se former avec Octet »). */
  formation?: Formation;
}

type Tri = 'oui' | 'non' | 'inconnu';

/** Bloc écrit par l'admin : ni note interne de test, ni gratuité (elle conditionne la publication). */
export interface Formation {
  id: string;
  officialTitle: string;
  pick: string;
  kind: string;
  need: string;
  level: string;
  prerequisites: string;
  modalities: string;
  durationMin: number | null;
  durationMax: number | null;
  stepMin: number | null;
  stepMax: number | null;
  account: Tri;
  certificate: Tri;
  enrollEnd: string;
  courseEnd: string;
  advice: string;
  related: string[];
  tested: boolean;
  favorite: boolean;
  note: string;
}

export type ResourceFormation = Resource & { formation: Formation };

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

function sansBlocInvalide(r: Resource): Resource {
  if (r.formation === undefined || formationValide(r.formation)) return r;
  const { formation: _ecarte, ...reste } = r;
  return reste;
}

/** Formation retirée après avoir été en ligne : son ancienne adresse propose d'autres formations. */
export interface Retiree { slug: string; title: string; reason: 'inscriptions' | 'retiree' }

export function parseCatalog(raw: unknown): { resources: Resource[]; taxonomies: Taxonomies; retirees: Retiree[]; duMois: { slug: string; month: string } | null } {
  // Ancienne forme (tableau) acceptée tant que l'admin n'a rien publié.
  const obj = Array.isArray(raw) ? { resources: raw } : (raw ?? {}) as { resources?: unknown; taxonomies?: Partial<Taxonomies>; retired?: unknown; featured?: unknown };
  const list = Array.isArray(obj.resources) ? obj.resources as Partial<Resource>[] : [];
  const taxonomies = { ...DEFAULT_TAXONOMIES, ...('taxonomies' in obj ? obj.taxonomies : {}) };
  const resources = list.filter(isPublishable).map(sansBlocInvalide).sort((a, b) => a.title.localeCompare(b.title, 'fr'));
  const enLigne = new Set(resources.map((r) => r.slug));
  // Une adresse revenue en ligne n'est plus une ancienne adresse.
  const retirees = (Array.isArray(obj.retired) ? obj.retired as Partial<Retiree>[] : [])
    .filter((x): x is Retiree => typeof x?.slug === 'string' && SLUG.test(x.slug) && !enLigne.has(x.slug) && typeof x.title === 'string' && x.title !== '' && (x.reason === 'inscriptions' || x.reason === 'retiree'));
  const f = obj.featured as { slug?: unknown; month?: unknown } | undefined;
  const duMois = f && typeof f.slug === 'string' && typeof f.month === 'string' && /^\d{4}-\d{2}$/.test(f.month) && resources.some((r) => r.slug === f.slug && r.formation)
    ? { slug: f.slug, month: f.month } : null;
  return { resources, taxonomies, retirees, duMois };
}

const catalog = parseCatalog(data);
export const resources: Resource[] = catalog.resources;
export const taxonomies: Taxonomies = catalog.taxonomies;

export const estFormation = (r: Resource): r is ResourceFormation => r.formation !== undefined;
/** Formations publiées, coups de cœur en tête. Les inscriptions closes sont retirées par l'admin, et masquées dans le navigateur d'ici là. */
export const formations: ResourceFormation[] = trier(resources.filter(estFormation));
export const retirees: Retiree[] = catalog.retirees;
/** Formation du mois choisie dans l'admin. Le navigateur vérifie encore le mois et les inscriptions. */
export const formationDuMois: { formation: ResourceFormation; month: string } | null = (() => {
  const formation = catalog.duMois && formations.find((r) => r.slug === catalog.duMois!.slug);
  return formation ? { formation, month: catalog.duMois!.month } : null;
})();

export const originLabel = (r: Pick<Resource, 'origin'>) => (r.origin === 'interne' ? 'Création du Singe' : 'Ressource externe');
export const byline = (r: Pick<Resource, 'author' | 'organization'>) => [r.author, r.organization].filter(Boolean).join(' — ');

export function frDate(iso: string): string {
  return new Date(`${iso}T12:00:00Z`).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
}

/** Valeur de filtre stable dans l'URL (?theme=autonomie-numerique). */
export function cle(value: string): string {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[’']/g, '-').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}
