import { getCollection } from 'astro:content';
import faitsALaMain from '../data/grands-decryptages.json';

/** Un grand décryptage, page faite à la main ou écrite par l'admin. */
export interface Grand {
  slug: string;
  title: string;
  description: string;
  pubDate: string;
  keywords: string;
  accroche: string;
  /** Visuel de partage propre à la page. */
  image?: string;
  /** Portrait d'Octet montré quand la page n'a pas de scène à explorer. */
  octet: string;
  loupe: boolean;
}

export const portrait = (attitude: string) => `/decryptages/octet-${attitude}.webp`;

/** Du plus récent au plus ancien. */
export async function getGrands(): Promise<Grand[]> {
  const mensuels = (await getCollection('mensuels')).map(({ id, data }): Grand => ({
    slug: id, title: data.title, description: data.description, pubDate: data.pubDate, keywords: data.keywords,
    accroche: data.accroche, octet: portrait(data.octet), loupe: false,
  }));
  const pilotes = faitsALaMain.map((d): Grand => ({ ...d, octet: portrait('loupe') }));
  return [...mensuels, ...pilotes].sort((a, b) => b.pubDate.localeCompare(a.pubDate));
}
