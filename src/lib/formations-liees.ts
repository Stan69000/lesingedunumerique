import { getCollection } from 'astro:content';
import { jeux, jeuPath } from './jeux';
import { chansons, chansonPath } from './ondes';
import { episodePath, getEpisodes } from './podcast';
import { adresseInterne } from './formations.mjs';

export interface ContenuLie { href: string; titre: string; genre: string }

let index: Promise<Map<string, ContenuLie>> | undefined;

async function construire(): Promise<Map<string, ContenuLie>> {
  const map = new Map<string, ContenuLie>();
  const ajouter = (href: string, titre: string, genre: string) => map.set(href, { href, titre, genre });
  for (const j of jeux) ajouter(jeuPath(j.slug), j.name, 'Jeu');
  for (const c of chansons) ajouter(chansonPath(c), c.titre, 'Chanson');
  for (const e of await getEpisodes()) ajouter(episodePath(e), e.data.title, 'Podcast');
  for (const p of await getCollection('blog', ({ data }) => !data.draft)) ajouter(`/blog/${p.id}/`, p.data.title, 'Article');
  for (const p of await getCollection('bd', ({ data }) => !data.draft)) ajouter(`/bd/${p.id}/`, p.data.title, 'BD');
  return map;
}

/**
 * Ressources du Singe liées à une formation, désignées par leur adresse
 * interne. Une adresse inconnue arrête la compilation : aucune route n'est inventée.
 */
export async function contenusLies(adresses: string[], fiche: string): Promise<ContenuLie[]> {
  index ??= construire();
  const connus = await index;
  return adresses.map((a) => {
    const trouve = adresseInterne(a) ? connus.get(a) : undefined;
    if (!trouve) throw new Error(`Exploratoire, fiche « ${fiche} » : la ressource liée « ${a} » n'existe pas sur le site (jeu, chanson, épisode, article ou BD attendu, sous la forme /chansons/mon-titre/).`);
    return trouve;
  });
}
