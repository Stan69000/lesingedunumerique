import { getCollection, type CollectionEntry } from 'astro:content';

export type Episode = CollectionEntry<'podcast'>;

export function episodePath(entry: Episode): string {
  return `/podcast/${entry.id}/`;
}

/**
 * Ordre du site : les épisodes de Noël en tête pendant les fêtes, en fin de
 * liste le reste de l'année ; à l'intérieur de chaque groupe, l'ordre choisi.
 * Le site se reconstruit plusieurs fois par jour, la bascule se fait seule.
 */
export function compareSite(a: Episode, b: Episode, now = new Date()): number {
  if (a.data.noel !== b.data.noel) {
    const premier = enPeriodeDeNoel(now) ? a.data.noel : b.data.noel;
    return premier ? -1 : 1;
  }
  return a.data.ordre - b.data.ordre || a.data.numero - b.data.numero;
}

/** Du 1er décembre au 6 janvier inclus (Épiphanie), heure de Paris. */
export function enPeriodeDeNoel(now = new Date()): boolean {
  const [mois, jour] = now
    .toLocaleDateString('fr-CA', { timeZone: 'Europe/Paris', month: '2-digit', day: '2-digit' })
    .split('-')
    .map(Number);
  return mois === 12 || (mois === 1 && jour <= 6);
}

/** Tout le catalogue publié sur le site, dans l'ordre d'affichage. */
export async function getEpisodes(now = new Date()): Promise<Episode[]> {
  const all = await getCollection('podcast');
  return all.filter((e) => !e.data.draft).sort((a, b) => compareSite(a, b, now));
}

/** Épisodes sortis sur les plateformes à la date du build, du plus récent au plus ancien. */
export async function getEpisodesDuFlux(now = new Date()): Promise<Episode[]> {
  const all = await getCollection('podcast');
  return all
    .filter((e) => !e.data.draft && e.data.sortie.getTime() <= now.getTime())
    .sort((a, b) => b.data.sortie.getTime() - a.data.sortie.getTime());
}

/** « 1 min 43 » pour l'affichage, « 00:01:43 » pour le flux. */
export function dureeLisible(secondes: number): string {
  const min = Math.floor(secondes / 60);
  const sec = secondes % 60;
  return min ? `${min} min ${String(sec).padStart(2, '0')}` : `${sec} s`;
}

export function dureeFlux(secondes: number): string {
  const h = Math.floor(secondes / 3600);
  const m = Math.floor((secondes % 3600) / 60);
  const s = secondes % 60;
  return [h, m, s].map((n) => String(n).padStart(2, '0')).join(':');
}

/** Durée ISO 8601 pour schema.org (PT1M43S). */
export function dureeIso(secondes: number): string {
  return `PT${Math.floor(secondes / 60)}M${secondes % 60}S`;
}

/**
 * Adresse d'écoute d'un MP3 : en production, le lien de comptage de l'admin
 * (compte la première requête d'une écoute puis renvoie vers le fichier du
 * site, cf. Admin-Sites-Astro core/lsdn/podcast-stats.ts). En dev, le fichier.
 */
const COMPTAGE = import.meta.env.DEV
  ? null
  : (import.meta.env.PUBLIC_LSDN_PODCAST_ENDPOINT ?? 'https://admin.stan-bouchet.fr/api/public/lsdn/podcast/');

export function audioEcoute(audio: string): string {
  return COMPTAGE ? `${COMPTAGE}${audio.split('/').pop()}` : audio;
}
