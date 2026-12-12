import { getCollection, type CollectionEntry } from 'astro:content';
import { ORDRE_ARTICLES_DE_FOND } from '../config/articles-de-fond';

/** Articles de fond publiés, dans l’ordre demandé ; un identifiant disparu est ignoré. */
export async function getArticlesDeFond(
  ids: readonly string[] = ORDRE_ARTICLES_DE_FOND,
): Promise<CollectionEntry<'blog'>[]> {
  const posts = await getCollection('blog', ({ data }) => !data.draft);
  return ids.flatMap((id) => posts.find((post) => post.id === id) ?? []);
}
