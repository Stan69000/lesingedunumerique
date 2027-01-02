import { getCollection } from 'astro:content';
import { siteSettings } from '../config/site';
import { resources, formations } from '../lib/exploratoire';
import { getPublishedBriefs } from '../lib/briefs';
import { getGrands } from '../lib/grands';
import { jeux, jeuPath } from '../lib/jeux';
import { getFichesPubliees, fichePath } from '../lib/atelier';
import { inscriptionsOuvertes } from '../config/newsletter';
import { editions } from '../lib/newsletter-editions';
import { adresseEdition } from '../lib/newsletter.mjs';
import { chansonPath, chansons } from '../lib/ondes';
import { episodePath, getEpisodes } from '../lib/podcast';
import { getPublishedMangas, mangaPath } from '../lib/mangas';
import { entree, jour, plusRecent } from '../lib/sitemap-dates.mjs';

/** Chemin et date de dernière modification, si elle est connue. */
type Page = [string, string | undefined];

export async function GET() {
  const posts = await getCollection('blog');
  const briefs = (await getPublishedBriefs()).filter((brief) => !brief.data.demo);
  const planches = (await getCollection('bd')).filter((planche) => !planche.data.draft);
  const fiches = await getFichesPubliees();
  const episodes = await getEpisodes();
  const mangas = await getPublishedMangas();
  const grands = await getGrands();

  const pages: Page[] = [
    ...posts.map((p): Page => [`/blog/${p.id}/`, plusRecent([p.data.pubDate, p.data.updatedDate])]),
    ...planches.map((p): Page => [`/bd/${p.id}/`, jour(p.data.pubDate)]),
    ...mangas.map((m): Page => [mangaPath(m), jour(m.data.pubDate)]),
    ...chansons.map((c): Page => [chansonPath(c), jour(c.publieeLe)]),
    ...episodes.map((e): Page => [episodePath(e), jour(e.data.sortie)]),
    ...jeux.map((j): Page => [jeuPath(j.slug), jour(j.publishedAt)]),
    ...editions.map((e): Page => [adresseEdition(e), jour(e.date)]),
    ...fiches.map((f): Page => [fichePath(f), plusRecent([f.data.pubDate, f.data.updatedDate])]),
    ...briefs.map((b): Page => [`/veille/briefs/${b.id}/`, jour(b.data.pubDate)]),
    ...grands.map((d): Page => [`/veille/briefs/${d.slug}/`, jour(d.pubDate)]),
    ...resources.map((r): Page => [`/ressources/${r.slug}/`, plusRecent([r.publishedAt, r.checkedAt])]),
  ];

  // Une page de rubrique change quand un de ses contenus paraît ou est corrigé.
  const sous = (...prefixes: string[]) =>
    plusRecent(pages.filter(([path]) => prefixes.some((p) => path.startsWith(p))).map(([, date]) => date));
  const rubriques: Record<string, string | undefined> = {
    '/': sous('/blog/', '/bd/', '/veille/briefs/'),
    '/blog/': sous('/blog/'),
    '/bd/': sous('/bd/'),
    '/bd/mangas/': sous('/bd/mangas/'),
    '/a-ecouter/': sous('/chansons/', '/podcast/'),
    '/podcast/': sous('/podcast/'),
    '/chansons/': sous('/chansons/'),
    '/veille/briefs/': sous('/veille/briefs/'),
    '/sensibilisation/jeux/': sous('/sensibilisation/jeux/'),
    '/ressources/': sous('/ressources/'),
    '/ressources/formations/': plusRecent(formations.flatMap((r) => [r.publishedAt, r.checkedAt])),
    '/outils/atelier/': sous('/outils/atelier/'),
    '/newsletter/archives/': plusRecent(editions.map((e) => e.date)),
  };

  const staticPaths = [
    '/',
    '/asso/',
    '/adhesion/',
    '/presse/',
    '/don/',
    '/livres/',
    '/livres/le-pere-noel-a-t-il-besoin-d-une-ia/',
    '/contact/',
    '/blog/',
    '/bd/',
    ...(mangas.length ? ['/bd/mangas/'] : []),
    '/a-ecouter/',
    '/podcast/',
    ...(chansons.length ? ['/chansons/'] : []),
    '/veille/',
    '/veille/briefs/',
    '/sensibilisation/jeux/',
    '/atelier/',
    '/atelier/declarer/',
    '/banane/',
    '/flux/',
    '/lexique/',
    '/outils/',
    '/outils/boussole/',
    '/outils/regard-octet/',
    '/outils/regard-octet/methodologie/',
    '/outils/rgaa-audit/',
    '/outils/rgaa-audit/criteres/',
    '/outils/rgaa-audit/confidentialite/',
    '/outils/astro-a11y/',
    '/ressources/',
    '/ressources/charte/',
    '/ressources/proposer/',
    // « Se former avec Octet » n'existe qu'avec une formation publiée.
    ...(formations.length ? ['/ressources/formations/'] : []),
    '/calendrier-avent-octet/',
    // L'atelier n'entre dans le sitemap qu'avec sa première fiche publiée.
    ...(fiches.length ? ['/outils/atelier/'] : []),
    ...(inscriptionsOuvertes || editions.length ? ['/newsletter/'] : []),
    ...(editions.length ? ['/newsletter/archives/'] : []),
    '/veille-sources/',
    '/numeros-utiles/',
    '/mes-donnees-ont-fuite/',
    '/suis-je-a-jour/',
    '/plan-du-site/',
    '/accessibilite/',
    '/accessibilite/suivi/',
    '/mentions-legales/',
    '/statistiques/',
  ];

  const urls = [
    ...staticPaths.map((path): Page => [path, rubriques[path]]),
    ...pages,
  ].map(([path, date]) => entree(new URL(path, siteSettings.siteUrl).toString(), date));

  const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join('\n')}
</urlset>`;

  return new Response(body, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
    },
  });
}
