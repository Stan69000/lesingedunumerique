import { trierEditions } from './newsletter.mjs';

export interface Bloc {
  id: string; kind: string; kicker: string; title: string; text: string;
  image: string; alt: string; decorative: boolean; url: string; linkLabel: string;
}
export interface Edition {
  version: 1; slug: string; number: number; title: string; description: string;
  theme: string; date: string; minutes: number; blocks: Bloc[];
}

const fichiers = import.meta.glob<Edition>('../data/newsletter/*.json', { eager: true, import: 'default' });
export const editions: Edition[] = trierEditions(Object.values(fichiers));
