// « Le point du jour » du Signal Clair, le fil d'actualité de l'association : son dernier
// épisode, lu dans le flux public au moment du build. Le site ne se reconstruit que 3 fois
// par jour : à l'ouverture de la page, le navigateur demande à l'admin s'il y a plus récent.
// Sans flux ni admin, le bloc garde ses liens.
export const POINT_DU_JOUR_URL = 'https://lesignalclair.fr/podcast';
export const POINT_DU_JOUR_APPLE = 'https://podcasts.apple.com/fr/podcast/le-point-du-jour-du-signal-clair/id6849104658';
export const POINT_DU_JOUR_SPOTIFY = 'https://open.spotify.com/show/2YmLHFfqGSqi1RZjwR1Ih7';
const FEED_URL = 'https://lesignalclair.fr/podcast/rss.xml';
const ORIGIN = 'https://lesignalclair.fr/';
const TIMEOUT_MS = 8000;

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };
const decode = (s) =>
  s.replace(/&(?:#(\d+)|#x([0-9a-f]+)|(amp|lt|gt|quot|apos));/gi, (raw, dec, hex, name) =>
    dec ? String.fromCodePoint(Number(dec)) : hex ? String.fromCodePoint(parseInt(hex, 16)) : ENTITIES[name.toLowerCase()] ?? raw);

const tag = (xml, name) => xml.match(new RegExp(`<${name}>(?:<!\\[CDATA\\[)?([\\s\\S]*?)(?:\\]\\]>)?</${name}>`))?.[1]?.trim() ?? null;

/** Premier épisode du flux (le plus récent), ou null s'il manque une donnée utile. */
export function parsePointDuJour(xml) {
  const item = xml.match(/<item>([\s\S]*?)<\/item>/)?.[1];
  if (!item) return null;
  const title = tag(item, 'title');
  const link = tag(item, 'link');
  const audio = item.match(/<enclosure\s+url="([^"]+)"/)?.[1];
  const pubDate = tag(item, 'pubDate');
  if (!title || !link || !audio || !pubDate) return null;
  const url = decode(link);
  const audioUrl = decode(audio);
  const date = new Date(pubDate);
  if (!url.startsWith(ORIGIN) || !audioUrl.startsWith(ORIGIN) || Number.isNaN(date.getTime())) return null;
  const duration = Number(tag(item, 'itunes:duration'));
  return { title: decode(title), url, audioUrl, date, durationSec: Number.isFinite(duration) && duration > 0 ? duration : null };
}

/** Réponse de l'admin, avec les mêmes exigences que le flux ; null si une donnée manque ou sort du Signal Clair. */
export function lireReponse(r) {
  if (!r || typeof r !== 'object' || typeof r.title !== 'string' || !r.title) return null;
  if (![r.url, r.audioUrl].every((u) => typeof u === 'string' && u.startsWith(ORIGIN))) return null;
  const date = new Date(r.date);
  if (Number.isNaN(date.getTime()) || !Number.isFinite(r.durationSec) || r.durationSec <= 0) return null;
  return { title: r.title, url: r.url, audioUrl: r.audioUrl, date, durationSec: r.durationSec };
}

const duree = (s) => (s >= 60 ? `${Math.floor(s / 60)} min ${String(Math.floor(s % 60)).padStart(2, '0')}` : `${Math.floor(s)} s`);

/** Ce que le bloc affiche, identique au build et après la mise à jour dans le navigateur. */
export function presenter(p) {
  const jour = p.date.toLocaleDateString('fr-FR', { timeZone: 'Europe/Paris', weekday: 'long', day: 'numeric', month: 'long' });
  return {
    meta: `Épisode du ${jour}${p.durationSec ? ` · ${duree(p.durationSec)}` : ''}`,
    piste: {
      t: 'actu', s: 'point-du-jour', ed: p.date.toISOString(), titre: p.title, sous: `Le Signal Clair, ${jour}`,
      href: '/a-ecouter/#point-du-jour', src: p.audioUrl, duree: p.durationSec ?? 0, image: '/ondes/point-du-jour-640.webp',
    },
  };
}

export async function getPointDuJour() {
  try {
    const res = await fetch(FEED_URL, { signal: AbortSignal.timeout(TIMEOUT_MS) });
    if (!res.ok) return null;
    return parsePointDuJour(await res.text());
  } catch {
    return null;
  }
}
