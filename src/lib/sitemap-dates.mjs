/**
 * Dates du sitemap (`lastmod`). Google n'en tient compte que si elles sont
 * justes : une page sans date connue n'en porte pas, jamais la date du build,
 * qui change trois fois par jour sans que la page ait bougé.
 */

/** Jour d'une date (AAAA-MM-JJ), ou undefined si elle manque, est illisible ou à venir. */
export function jour(date, maintenant = new Date()) {
  if (!date) return undefined;
  const d = new Date(date);
  if (Number.isNaN(d.getTime()) || d > maintenant) return undefined;
  return d.toISOString().slice(0, 10);
}

/** Jour le plus récent d'une liste : date d'une page qui présente d'autres pages. */
export function plusRecent(dates, maintenant = new Date()) {
  return dates.map((d) => jour(d, maintenant)).filter(Boolean).sort().at(-1);
}

export function entree(url, lastmod) {
  return `  <url>
    <loc>${url}</loc>${lastmod ? `
    <lastmod>${lastmod}</lastmod>` : ''}
  </url>`;
}
