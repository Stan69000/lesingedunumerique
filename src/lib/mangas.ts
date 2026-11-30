import { getCollection, type CollectionEntry } from 'astro:content';

export function mangaPath(manga: CollectionEntry<'mangas'>) {
  return `/bd/mangas/${manga.id}/`;
}

export async function getPublishedMangas() {
  return (await getCollection('mangas', ({ data }) => !data.draft))
    .sort((a, b) => b.data.pubDate.getTime() - a.data.pubDate.getTime());
}
