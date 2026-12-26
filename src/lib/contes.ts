import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { siteSettings } from '../config/site';
import { publisherRef } from './schema-org';

interface Bloc { type: string; lignes?: string[]; question?: string; questions?: string[]; choix?: { texte: string }[] }
export interface Conte {
  id: string; tome: string; titre: string; accroche: string; public: string; collection: string;
  pages: { nom: string; blocs: Bloc[]; planche: { src: string; petite: string } }[];
}

export const contes = [
  { id: 'le-cadeau-impossible', path: '/blog/les-aventures-d-octet-commencent-ici-decouvrez-le-cadeau-impossible/' },
  { id: 'pere-noel-ia', path: '/livres/le-pere-noel-a-t-il-besoin-d-une-ia/' },
];

export const baseConte = (id: string) => `/histoires/${id}/`;
export const lireConte = (id: string): Conte => JSON.parse(readFileSync(join(process.cwd(), 'public/histoires', id, 'histoire.json'), 'utf8'));
export const couverture = (id: string) => baseConte(id) + lireConte(id).pages[0].planche.petite;
export const lignesDe = (bloc: Bloc) => bloc.lignes ?? [bloc.question ?? '', ...(bloc.questions ?? []), ...(bloc.choix ?? []).map((c) => c.texte)].filter(Boolean);

/** Fiche schema.org d’un conte : un livre illustré, gratuit, à lire en ligne. */
export function livreSchema({ id, path }: (typeof contes)[number]) {
  const conte = lireConte(id);
  const absolu = (chemin: string) => new URL(chemin, siteSettings.siteUrl).toString();
  const age = conte.public.match(/(\d+) ans/)?.[1];
  return {
    '@type': 'Book',
    '@id': `${absolu(path)}#livre`,
    name: conte.titre.replace(/\u00a0/g, ' '),
    url: absolu(path),
    description: `${conte.accroche} ${conte.public}.`,
    image: absolu(couverture(id)),
    inLanguage: 'fr-FR',
    bookFormat: 'https://schema.org/EBook',
    isAccessibleForFree: true,
    numberOfPages: conte.pages.length,
    ...(age ? { typicalAgeRange: `${age}-` } : {}),
    position: Number(conte.tome.match(/\d+/)?.[0]) || undefined,
    isPartOf: { '@type': 'BookSeries', name: conte.collection, url: absolu('/livres/') },
    author: publisherRef,
    publisher: publisherRef,
  };
}
