// « Le point du jour » du Signal Clair, le fil d'actualité de l'association : son dernier
// épisode, lu dans le flux public au moment du build (le site se reconstruit 3 fois par
// jour). Sans flux, la page Podcast garde un simple lien.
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

export async function getPointDuJour() {
  try {
    const res = await fetch(FEED_URL, { signal: AbortSignal.timeout(TIMEOUT_MS) });
    if (!res.ok) return null;
    return parsePointDuJour(await res.text());
  } catch {
    return null;
  }
}
