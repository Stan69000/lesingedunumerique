import { getCollection } from 'astro:content';
import { siteSettings } from '../config/site';
import { resources } from '../lib/exploratoire';
import { getPublishedBriefs } from '../lib/briefs';
import { jeux, jeuPath } from '../lib/jeux';
import { getFichesPubliees, fichePath } from '../lib/atelier';
import { inscriptionsOuvertes } from '../config/newsletter';
import { editions } from '../lib/newsletter-editions';
import { adresseEdition } from '../lib/newsletter.mjs';
import { chansonPath, chansons } from '../lib/ondes';
import { episodePath, getEpisodes } from '../lib/podcast';

export async function GET() {
  const posts = await getCollection('blog');
  const briefs = (await getPublishedBriefs()).filter((brief) => !brief.data.demo);
  const planches = (await getCollection('bd')).filter((planche) => !planche.data.draft);
  const fiches = await getFichesPubliees();
  const episodes = await getEpisodes();

  const staticPaths = [
    '/',
    '/asso/',
    '/adhesion/',
    '/don/',
    '/livres/',
    '/livres/le-pere-noel-a-t-il-besoin-d-une-ia/',
    '/contact/',
    '/blog/',
    '/bd/',
    '/a-ecouter/',
    '/podcast/',
    ...(chansons.length ? ['/chansons/'] : []),
    '/veille/',
    '/veille/briefs/',
    '/sensibilisation/',
    '/sensibilisation/jeux/',
    '/atelier/',
    '/atelier/declarer/',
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
    '/calendrier-avent-octet/',
    // L'atelier n'entre dans le sitemap qu'avec sa première fiche publiée.
    ...(fiches.length ? ['/outils/atelier/'] : []),
    ...(inscriptionsOuvertes || editions.length ? ['/newsletter/'] : []),
    ...(editions.length ? ['/newsletter/archives/'] : []),
    '/veille-sources/',
    '/numeros-utiles/',
    '/mes-donnees-ont-fuite/',
    '/plan-du-site/',
    '/accessibilite/',
    '/mentions-legales/',
    '/statistiques/',
  ];

  const urls = [
    ...staticPaths.map((path) => new URL(path, siteSettings.siteUrl).toString()),
    ...posts.map((post) => new URL(`/blog/${post.id}/`, siteSettings.siteUrl).toString()),
    ...planches.map((planche) => new URL(`/bd/${planche.id}/`, siteSettings.siteUrl).toString()),
    ...chansons.map((c) => new URL(chansonPath(c), siteSettings.siteUrl).toString()),
    ...episodes.map((episode) => new URL(episodePath(episode), siteSettings.siteUrl).toString()),
    ...jeux.map((jeu) => new URL(jeuPath(jeu.slug), siteSettings.siteUrl).toString()),
    ...editions.map((edition) => new URL(adresseEdition(edition), siteSettings.siteUrl).toString()),
    ...fiches.map((fiche) => new URL(fichePath(fiche), siteSettings.siteUrl).toString()),
    ...briefs.map((brief) => new URL(`/veille/briefs/${brief.id}/`, siteSettings.siteUrl).toString()),
    ...resources.map((r) => new URL(`/ressources/${r.slug}/`, siteSettings.siteUrl).toString()),
  ];

  const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls
  .map(
    (url) => `  <url>
    <loc>${url}</loc>
  </url>`,
  )
  .join('\n')}
</urlset>`;

  return new Response(body, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
    },
  });
}
