import plateformes from '../data/podcast-plateformes.json';
import { siteSettings } from './site';

export const podcastSettings = {
  title: 'Le Singe du Numérique, le podcast',
  slogan: 'Un réflexe à la fois',
  description:
    'De courtes histoires immersives pour apprendre, avec Octet, les bons réflexes face aux arnaques et aux pièges du numérique. Histoires fictives, voix générées par IA. Un podcast proposé par l’association Le Singe du Numérique (lesingedunumerique.fr). L’actualité, elle, est dans Le point du jour du Signal Clair, le fil d’actualité de l’association.',
  // Mention validée le 18/12/2026 : le scénario est écrit avec l'aide de l'IA,
  // l'audio ne le dit pas (il ne parle que des voix), l'écrit le précise.
  mentionIa:
    'Sujet choisi, vérifié et validé par l’association Le Singe du Numérique. Scénario écrit avec l’aide de l’IA. Voix générées par IA.',
  appelPlateformes: 'Abonnez-vous et dites-nous ce que vous en avez pensé sur lesingedunumerique.fr.',
  author: 'Le Singe du Numérique',
  ownerEmail: 'contact@lesingedunumerique.fr',
  image: '/podcast/jaquette.png',
  imageAlt: 'Jaquette du podcast : un carnet où Octet note le réflexe à garder en tête, et un crayon jaune.',
  // Catégories Apple Podcasts (liste fermée, en anglais).
  categories: [{ category: 'Education', sub: 'How To' }, { category: 'Technology' }],
  feedPath: '/podcast.xml',
  // Liens d'écoute, remplis depuis l'admin une fois le flux validé par chaque
  // plateforme (src/data/podcast-plateformes.json).
  plateformes: plateformes as { apple: string; spotify: string },
  // À part : l'admin réécrit le fichier des plateformes et ne connaît pas YouTube.
  youtube: `${siteSettings.youtubeUrl}/podcasts`,
} as const;
