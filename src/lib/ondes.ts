import { readFileSync } from 'node:fs';
import { getEntry } from 'astro:content';
import donnees from '../data/ondes.json';
import { audioEcoute, dureeLisible, episodePath, getEpisodes, type Episode } from './podcast';
import { planchePath } from './bd';
import { mangaPath } from './mangas';
import { jeux, jeuPath } from './jeux';
import { resources } from './exploratoire';
import { getPublishedBriefs } from './briefs';
import { getFichesPubliees, fichePath } from './atelier';

/**
 * Les Ondes d'Octet. Le catalogue des chansons est écrit par l'admin
 * (core/lsdn/ondes-repo.ts) et ne contient que des chansons publiées : aucun
 * brouillon ni lien de travail n'arrive dans ce dépôt, qui est public. Les
 * podcasts restent dans src/content/podcast, seule source de leur flux RSS.
 */

export interface Fichier { fichier: string; taille: number; duree?: number }
export interface Chanson {
  id: string; slug: string; titre: string; interprete: string; style: string; resume: string; reflexe: string;
  publics: string[]; themes: string[]; motsCles: string[]; ordre: number; publieeLe: string; duree: number;
  credits: string; mentionIa: string; telechargement: boolean; paroles: string; reperes: { t: number; texte: string }[];
  audio: Fichier; instrumental: Fichier | null; karaoke: Fichier | null; fiche: Fichier | null;
  pochette: { fichier: string; vignette: string; alt: string } | null;
  activite: { titre: string; etapes: { titre: string; texte: string }[]; adulte: string } | null;
  defi: { gestes: { parole: string; geste: string; assis: string }[]; legende: string } | null;
  liens: { youtube: string; spotify: string; apple: string; deezer: string };
  relations: { id: string; note: string }[];
}

/** Ce que le lecteur doit savoir d'une piste ; le reste est dans la page. */
export interface Piste { t: 'chanson' | 'podcast' | 'actu'; s: string; titre: string; sous: string; href: string; src: string; duree: number; image: string;
  /** Version instrumentale ou karaoké : jouée par le même lecteur, jamais comptée comme une écoute de la chanson. */
  v?: 'instrumental' | 'karaoke';
  /** Édition du point du jour : une même émission, un son différent chaque jour. */
  ed?: string }

export interface Titre extends Piste {
  resume: string; publics: string[]; themes: string[]; format: string; date: number; ordre: number; nouveau: boolean;
  /** Pochette de la fiche ; sans elle, la carte dessine un visuel de repli. */
  pochette: { src: string; alt: string } | null;
  recherche: string;
}

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const NOM = /^[a-z0-9-]+\.(?:mp3|jpg|webp|pdf)$/;

/** Garde-fou : une chanson incomplète ou sans MP3 n'est jamais rendue. */
export function estPubliable(c: Partial<Chanson>): c is Chanson {
  return typeof c.slug === 'string' && SLUG.test(c.slug)
    && Boolean(c.titre && c.interprete && c.resume && c.reflexe && c.paroles && c.credits && c.mentionIa && c.publieeLe)
    && typeof c.duree === 'number' && c.duree > 0
    && typeof c.audio?.fichier === 'string' && NOM.test(c.audio.fichier) && c.audio.fichier.endsWith('.mp3')
    && [c.publics, c.themes, c.motsCles, c.reperes, c.relations].every(Array.isArray)
    && typeof c.liens === 'object';
}

// Essais seulement : catalogue fictif lu au build (tests/ondes-catalogue-fictif.mjs). Jamais défini en production.
const essai = process.env.ONDES_CATALOGUE;
const brut = (essai ? JSON.parse(readFileSync(essai, 'utf8')) : donnees) as { alaune: string | null; chansons: Partial<Chanson>[] };

export const chansons: Chanson[] = brut.chansons.filter(estPubliable).sort((a, b) => a.ordre - b.ordre || a.slug.localeCompare(b.slug));
export const alaune: Chanson | null = chansons.find((c) => c.slug === brut.alaune) ?? chansons[0] ?? null;
/** Chanson du défi : le titre à la une s'il le propose, sinon la première qui le propose. */
export const chansonDefi: Chanson | null = alaune?.defi ? alaune : chansons.find((c) => c.defi) ?? null;

const MEDIAS = import.meta.env.PUBLIC_LSDN_ONDES_ENDPOINT
  ?? (import.meta.env.DEV ? 'http://localhost:3000/api/public/lsdn/ondes/' : 'https://admin.stan-bouchet.fr/api/public/lsdn/ondes/');
export const mediaUrl = (fichier: string) => (NOM.test(fichier) ? `${MEDIAS}${fichier}` : '');
export const telechargementUrl = (fichier: string) => `${mediaUrl(fichier)}?dl=1`;
export const chansonPath = (c: Pick<Chanson, 'slug'>) => `/chansons/${c.slug}/`;

const REPLI = '/ondes/octet-casque-720.webp';
const NOUVEAU_MS = 30 * 24 * 60 * 60 * 1000;

export function titreDeChanson(c: Chanson, maintenant = Date.now()): Titre {
  const date = Date.parse(c.publieeLe);
  return {
    t: 'chanson', s: c.slug, titre: c.titre, sous: c.interprete, href: chansonPath(c), src: mediaUrl(c.audio.fichier), duree: c.duree,
    image: c.pochette ? mediaUrl(c.pochette.vignette) : REPLI,
    pochette: { src: c.pochette ? mediaUrl(c.pochette.vignette) : REPLI, alt: '' },
    resume: c.resume, publics: c.publics, themes: c.themes, format: c.style, date, ordre: c.ordre, nouveau: maintenant - date < NOUVEAU_MS,
    recherche: [c.titre, c.interprete, c.resume, c.style, ...c.themes, ...c.publics, ...c.motsCles, 'chanson'].join(' '),
  };
}

/** `rang` : place de l'épisode dans l'ordre du site (Noël en tête pendant les fêtes). */
export function titreDePodcast(e: Episode, rang: number, maintenant = Date.now()): Titre {
  // Un épisode est sur le site avant sa sortie sur les plateformes : une date à venir n'est pas une nouveauté.
  const sortie = e.data.sortie.getTime();
  const date = sortie <= maintenant ? sortie : 0;
  return {
    t: 'podcast', s: e.id, titre: e.data.title, sous: 'Le podcast d’Octet', href: episodePath(e), src: audioEcoute(e.data.audio), duree: e.data.duree,
    image: '/ondes/podcast-640.webp', pochette: null,
    resume: e.data.description, publics: e.data.publics, themes: e.data.themes, format: 'Histoire courte', date, ordre: 1000 + rang,
    nouveau: maintenant - date < NOUVEAU_MS,
    recherche: [e.data.title, e.data.description, ...e.data.themes, ...e.data.publics, 'podcast épisode'].join(' '),
  };
}

export const titresChansons = (): Titre[] => chansons.map((c) => titreDeChanson(c));
export const titresPodcasts = async (): Promise<Titre[]> => (await getEpisodes()).map((e, i) => titreDePodcast(e, i));

export const pisteDe = ({ t, s, titre, sous, href, src, duree, image }: Titre): Piste => ({ t, s, titre, sous, href, src, duree, image });
export { dureeLisible };

export interface Lien { href: string; titre: string; type: string; note: string }

/** Contenu associé, seulement s'il existe et s'il est en ligne ; sinon il est omis sans bloquer le site. */
export async function resoudre({ id, note }: { id: string; note: string }): Promise<Lien | null> {
  const [type, slug] = id.split(':') as [string, string];
  const lien = (href: string, titre: string, nom: string): Lien => ({ href, titre, type: nom, note });
  if (type === 'chanson') {
    const c = chansons.find((x) => x.slug === slug);
    return c ? lien(chansonPath(c), c.titre, 'Chanson') : null;
  }
  if (type === 'podcast') {
    const e = (await getEpisodes()).find((x) => x.id === slug);
    return e ? lien(episodePath(e), e.data.title, 'Podcast') : null;
  }
  if (type === 'bd') {
    const b = await getEntry('bd', slug);
    return b && !b.data.draft ? lien(planchePath(b), b.data.title, 'BD') : null;
  }
  if (type === 'mangas') {
    const m = await getEntry('mangas', slug);
    return m && !m.data.draft ? lien(mangaPath(m), m.data.title, 'Manga') : null;
  }
  if (type === 'blog') {
    const a = await getEntry('blog', slug);
    return a && !a.data.draft ? lien(`/blog/${a.id}/`, a.data.title, 'Article') : null;
  }
  if (type === 'briefs') {
    const b = (await getPublishedBriefs()).find((x) => x.id === slug && !x.data.demo);
    return b ? lien(`/veille/briefs/${b.id}/`, b.data.title, 'Décryptage') : null;
  }
  if (type === 'jeux') {
    const j = jeux.find((x) => x.slug === slug);
    return j ? lien(jeuPath(j.slug), j.name, 'Jeu') : null;
  }
  if (type === 'exploratoire') {
    const r = resources.find((x) => x.slug === slug);
    return r ? lien(`/ressources/${r.slug}/`, r.title, 'Ressource') : null;
  }
  if (type === 'atelier') {
    const f = (await getFichesPubliees()).find((x) => x.id === slug);
    return f ? lien(fichePath(f), f.data.title, 'Atelier') : null;
  }
  return null;
}

export const resoudreTout = async (relations: { id: string; note: string }[]): Promise<Lien[]> =>
  (await Promise.all(relations.map(resoudre))).filter((l): l is Lien => l !== null);

/** Lien retour : chansons publiées qui citent ce contenu. */
export const chansonsLiees = (id: string): Chanson[] => chansons.filter((c) => c.relations.some((r) => r.id === id));
