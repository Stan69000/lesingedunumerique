import { readFileSync } from 'node:fs';
import { join } from 'node:path';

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
