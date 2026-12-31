/**
 * IndexNow : prévient Bing, Yandex, Seznam… des pages nouvelles ou modifiées à
 * chaque mise en ligne. Google n'utilise pas ce protocole.
 *
 *   node scripts/indexnow.mjs avant <fichier>    garde le sitemap en ligne, avant l'envoi FTP
 *   node scripts/indexnow.mjs apres <fichier> [--dry-run]
 *                                                compare avec dist/sitemap.xml et prévient les moteurs
 *
 * La clé est publique par construction : les moteurs la relisent dans
 * /indexnow.txt pour vérifier que l'envoi vient bien du site.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const SITE = 'https://lesingedunumerique.fr';
const ENDPOINT = 'https://api.indexnow.org/indexnow';
const JOUR_MS = 24 * 60 * 60 * 1000;

/** Adresse → lastmod ('' sans date). */
export function lireSitemap(xml) {
  return new Map([...xml.matchAll(/<url>([\s\S]*?)<\/url>/g)].map(([, bloc]) => [
    bloc.match(/<loc>\s*([^<\s]+)\s*<\/loc>/)?.[1] ?? '',
    bloc.match(/<lastmod>\s*([^<\s]+)\s*<\/lastmod>/)?.[1] ?? '',
  ]).filter(([url]) => url.startsWith(`${SITE}/`)));
}

/**
 * Pages à signaler : ajoutées, retirées (les moteurs découvrent alors la 404)
 * ou dont la date a changé. Sans sitemap précédent, O2Switch refusant parfois
 * une machine GitHub, on se rabat sur les pages datées des deux derniers jours.
 */
export function aSignaler(avant, apres, maintenant = new Date()) {
  if (!avant?.size) {
    const seuil = new Date(maintenant.getTime() - 2 * JOUR_MS).toISOString().slice(0, 10);
    return [...apres].filter(([, date]) => date >= seuil).map(([url]) => url);
  }
  return [
    ...[...apres].filter(([url, date]) => !avant.has(url) || (date && date !== avant.get(url))).map(([url]) => url),
    ...[...avant.keys()].filter((url) => !apres.has(url)),
  ];
}

export async function envoyer(urls, cle, fetchImpl = fetch) {
  const res = await fetchImpl(ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify({ host: new URL(SITE).host, key: cle, keyLocation: `${SITE}/indexnow.txt`, urlList: urls }),
    signal: AbortSignal.timeout(15_000),
  });
  if (!res.ok) throw new Error(`IndexNow a répondu ${res.status}`);
  return res.status;
}

async function main([etape, fichier, option]) {
  if (etape === 'avant' && fichier) {
    const res = await fetch(`${SITE}/sitemap.xml`, { signal: AbortSignal.timeout(20_000) });
    const xml = res.ok ? await res.text() : '';
    if (!lireSitemap(xml).size) throw new Error(`Sitemap en ligne illisible (HTTP ${res.status})`);
    writeFileSync(fichier, xml);
    return;
  }
  if (etape === 'apres' && fichier) {
    const apres = lireSitemap(readFileSync('dist/sitemap.xml', 'utf8'));
    const avant = existsSync(fichier) ? lireSitemap(readFileSync(fichier, 'utf8')) : null;
    const urls = aSignaler(avant, apres);
    console.log(`${urls.length} page(s) à signaler${avant ? '' : ' (sitemap précédent indisponible)'}`);
    urls.forEach((url) => console.log(`- ${url}`));
    if (!urls.length || option === '--dry-run') return;
    console.log(`IndexNow : HTTP ${await envoyer(urls, readFileSync('dist/indexnow.txt', 'utf8').trim())}`);
    return;
  }
  throw new Error('Usage : node scripts/indexnow.mjs avant|apres <fichier> [--dry-run]');
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main(process.argv.slice(2)).catch((err) => {
    console.error(err.message);
    process.exit(1);
  });
}
