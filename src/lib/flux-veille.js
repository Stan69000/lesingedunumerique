export const VEILLE_BLOCKS = [
  {
    key: 'arnaques',
    title: 'Dernières arnaques',
    flux: 'https://www.google.fr/alerts/feeds/01273499914718871183/5082566693348274241',
  },
  {
    key: 'failles',
    title: 'Dernières fuites de données',
    flux: 'https://bonjourlafuite.eu.org/feed.xml',
  },
  {
    key: 'cyber',
    title: 'Actu',
    flux: 'https://news.google.com/rss/search?q=(cybers%C3%A9curit%C3%A9%20OR%20ran%C3%A7ongiciel%20OR%20vuln%C3%A9rabilit%C3%A9)%20(site:cert.ssi.gouv.fr%20OR%20site:anssi.gouv.fr%20OR%20site:numerama.com%20OR%20site:lemonde.fr)&hl=fr&gl=FR&ceid=FR:fr',
  },
  {
    key: 'associations',
    title: 'Actu associations',
    flux: 'https://news.google.com/rss/search?q=(association%20num%C3%A9rique%20OR%20cybers%C3%A9curit%C3%A9%20associations)%20(site:associations.gouv.fr%20OR%20site:service-public.fr%20OR%20site:banque-france.fr)&hl=fr&gl=FR&ceid=FR:fr',
  },
];

function decodeHtmlEntities(input = '') {
  return input
    .replaceAll('&lt;', '<')
    .replaceAll('&gt;', '>')
    .replaceAll('&quot;', '"')
    .replaceAll('&#39;', "'")
    .replaceAll('&nbsp;', ' ')
    .replaceAll('&#160;', ' ')
    // En dernier : sinon « &amp;lt; » serait décodé deux fois.
    .replaceAll('&amp;', '&');
}

function stripHtml(input = '') {
  return decodeHtmlEntities(String(input).replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
}

function unwrapGoogleRedirect(url = '') {
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.toLowerCase();
    if (!host.includes('google.') || parsed.pathname !== '/url') return url;
    const target = parsed.searchParams.get('url') || parsed.searchParams.get('q') || '';
    return target || url;
  } catch {
    return url;
  }
}

function getBestUrl(item) {
  if (item?.canonical?.[0]?.href) return item.canonical[0].href;
  if (item?.alternate?.[0]?.href) return item.alternate[0].href;
  return '';
}

function normalizeUrl(url) {
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return '';
    }
    const blockedPrefixes = ['utm_', 'fbclid', 'gclid', 'mc_cid', 'mc_eid'];
    for (const key of [...parsed.searchParams.keys()]) {
      if (blockedPrefixes.some((prefix) => key.startsWith(prefix))) {
        parsed.searchParams.delete(key);
      }
    }
    const keepHashAsIdentity = parsed.pathname === '/' && !parsed.search && Boolean(parsed.hash);
    if (!keepHashAsIdentity) {
      parsed.hash = '';
    }
    let normalized = parsed.toString();
    if (normalized.endsWith('/')) {
      normalized = normalized.slice(0, -1);
    }
    return normalized;
  } catch {
    return '';
  }
}

function domainFromUrl(url = '') {
  try {
    return new URL(url).hostname.replace(/^www\./i, '').toLowerCase();
  } catch {
    return '';
  }
}

function normalizeSourceLabel(rawSource = '', articleUrl = '', blockKey = '') {
  const source = stripHtml(rawSource || '').trim();
  const normalized = source
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  const domain = domainFromUrl(articleUrl);

  if (blockKey === 'failles' && (domain === 'bonjourlafuite.eu.org' || domain.endsWith('.bonjourlafuite.eu.org'))) {
    return 'bonjourlafuite.eu.org';
  }

  if (blockKey === 'failles' && (normalized.includes('fuite aujourd') || normalized.includes('fuite aujourdhui'))) {
    return 'bonjourlafuite.eu.org';
  }

  if (!source || normalized === 'source externe' || normalized === 'source inconnue') {
    return domain || 'Source externe';
  }

  if (source.length > 48 && domain) {
    return domain;
  }

  return source;
}

function getPublishedAt(item) {
  if (typeof item?.published === 'number') {
    return new Date(item.published * 1000).toISOString();
  }
  if (item?.updated) {
    return new Date(item.updated).toISOString();
  }
  return new Date().toISOString();
}

function toTagList(item) {
  const categories = Array.isArray(item?.categories) ? item.categories : [];
  const blockedTags = new Set([
    'read',
    'reading-list',
    'starred',
    'kept-unread',
    'tracking-kept-unread',
    'broadcast',
    'saved',
    'lock',
    'shared',
  ]);

  return categories
    .map((category) => String(category).split('/').pop())
    .filter(Boolean)
    .map((tag) => String(tag).trim())
    .filter((tag) => {
      if (!tag) return false;
      const normalized = tag.toLowerCase();
      return !normalized.startsWith('state') && !normalized.startsWith('label') && !blockedTags.has(normalized);
    });
}

const THEME_TAG_RULES = [
  { tag: 'phishing', terms: ['phishing', 'hameconnage', 'hameçonnage'] },
  { tag: 'smishing', terms: ['smishing', 'sms frauduleux', 'sms'] },
  { tag: 'vishing', terms: ['vishing', 'appel frauduleux', 'faux conseiller'] },
  { tag: 'fuite de données', terms: ['fuite de donnees', 'fuite de données', 'data breach'] },
  { tag: 'fraude bancaire', terms: ['fraude bancaire', 'carte bancaire', 'iban', 'banque'] },
  { tag: 'usurpation d identite', terms: ['usurpation', "usurpation d'identite", "usurpation d’identité"] },
  { tag: 'malware', terms: ['malware', 'rancongiciel', 'rançongiciel', 'ransomware'] },
];

function detectThemeTags(text = '') {
  const normalized = String(text)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

  const tags = [];
  for (const rule of THEME_TAG_RULES) {
    if (rule.terms.some((term) => normalized.includes(term.normalize('NFD').replace(/[\u0300-\u036f]/g, '')))) {
      tags.push(rule.tag);
    }
    if (tags.length >= 3) break;
  }
  return tags;
}

function normalizeArticle(item, blockKey) {
  const rawUrl = unwrapGoogleRedirect(getBestUrl(item));
  const url = normalizeUrl(rawUrl);
  const title = stripHtml(item?.title || 'Article sans titre');
  const source = normalizeSourceLabel(item?.origin?.title || '', url, blockKey);
  const summaryHtml = item?.summary?.content || item?.content?.content || '';
  const summary = stripHtml(summaryHtml);
  const id = String(item?.id || `${title}-${url}`);
  const baseTags = toTagList(item);
  const inferredThemeTags = blockKey === 'arnaques' && baseTags.length === 0 ? detectThemeTags(`${title} ${summary}`) : [];

  return {
    id,
    title,
    url,
    normalizedUrl: url,
    source,
    publishedAt: getPublishedAt(item),
    summary,
    tags: [...new Set([...baseTags, ...inferredThemeTags])],
    blockKey,
  };
}

const SCAM_KEYWORDS = [
  'arnaque',
  'escroquerie',
  'phishing',
  'hameconnage',
  'hameçonnage',
  'smishing',
  'vishing',
  'fraude',
  'faux conseiller',
  'faux livreur',
  'faux colis',
  'usurpation',
  'spoofing',
  'carte bancaire',
  'iban',
  'compte bancaire',
  'vol de donnees',
  'vol de données',
  'arnaques',
];

const SCAM_CYBER_CONTEXT_KEYWORDS = [
  'cyber',
  'internet',
  'en ligne',
  'mail',
  'email',
  'sms',
  'telephone',
  'téléphone',
  'application',
  'banque',
  'bancaire',
  'paiement',
  'livraison',
  'colis',
  'reseau social',
  'réseau social',
  'compte',
  'mot de passe',
  'code de verification',
  'code de vérification',
  'donnees personnelles',
  'données personnelles',
  'identite',
  'identité',
  'site web',
];

const SCAM_PRIORITY_DOMAINS = [
  'cybermalveillance.gouv.fr',
  'service-public.fr',
  'economie.gouv.fr',
  'franceinfo.fr',
  'lemonde.fr',
  'lefigaro.fr',
  'bfmtv.com',
  'francetvinfo.fr',
];

function extractDomain(url = '') {
  try {
    return new URL(url).hostname.toLowerCase();
  } catch {
    return '';
  }
}

function countKeywordMatches(text, keywords) {
  return keywords.reduce((acc, keyword) => {
    return acc + (text.includes(normalizeTextForSearch(keyword)) ? 1 : 0);
  }, 0);
}

function normalizeTextForSearch(value = '') {
  return String(value)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

function keepOnlyScamArticles(articles) {
  const withScore = articles.map((article) => {
    const titleText = normalizeTextForSearch(article.title || '');
    const summaryText = normalizeTextForSearch(article.summary || '');
    const tagsText = normalizeTextForSearch((article.tags || []).join(' '));
    const combinedText = `${titleText} ${summaryText} ${tagsText}`;

    const scamInTitle = countKeywordMatches(titleText, SCAM_KEYWORDS);
    const scamInBody = countKeywordMatches(`${summaryText} ${tagsText}`, SCAM_KEYWORDS);
    const cyberContext = countKeywordMatches(combinedText, SCAM_CYBER_CONTEXT_KEYWORDS);

    const sourceDomain = extractDomain(article.url);
    const sourceLabel = normalizeTextForSearch(article.source || '');
    const hasPrioritySource = SCAM_PRIORITY_DOMAINS.some(
      (domain) => sourceDomain.endsWith(domain) || sourceLabel.includes(normalizeTextForSearch(domain)),
    );

    const score = scamInTitle * 3 + scamInBody * 1 + cyberContext * 1 + (hasPrioritySource ? 2 : 0);
    const isTargeted = scamInTitle > 0 && (cyberContext > 0 || hasPrioritySource);

    return { article, score, isTargeted };
  });

  const filtered = withScore
    .filter((entry) => entry.isTargeted || entry.score >= 5)
    .sort((a, b) => b.score - a.score)
    .map((entry) => entry.article);

  if (filtered.length > 0) return filtered;

  return withScore
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 20)
    .map((entry) => entry.article);
}

function decodeXmlEntities(input = '') {
  return String(input)
    .replaceAll('&lt;', '<')
    .replaceAll('&gt;', '>')
    .replaceAll('&quot;', '"')
    .replaceAll('&apos;', "'")
    .replaceAll('&nbsp;', ' ')
    .replaceAll('&#160;', ' ')
    // En dernier : sinon « &amp;lt; » serait décodé deux fois.
    .replaceAll('&amp;', '&');
}

function extractXmlTagValue(block, tagName) {
  const regex = new RegExp(`<${tagName}[^>]*>([\\s\\S]*?)<\\/${tagName}>`, 'i');
  const match = block.match(regex);
  if (!match) return '';
  return decodeXmlEntities(match[1].replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').trim());
}

function extractXmlTagValues(block, tagName) {
  const regex = new RegExp(`<${tagName}[^>]*>([\\s\\S]*?)<\\/${tagName}>`, 'gi');
  const values = [];
  let match = regex.exec(block);
  while (match) {
    values.push(decodeXmlEntities(match[1].replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').trim()));
    match = regex.exec(block);
  }
  return values.filter(Boolean);
}

function extractXmlTagAttribute(block, tagName, attributeName) {
  const regex = new RegExp(`<${tagName}\\b[^>]*\\b${attributeName}=["']([^"']+)["'][^>]*\\/?>`, 'i');
  const match = block.match(regex);
  if (!match) return '';
  return decodeXmlEntities(match[1].trim());
}

function extractAtomCategoryTerms(block) {
  const regex = /<category\b[^>]*\bterm=["']([^"']+)["'][^>]*\/?>/gi;
  const values = [];
  let match = regex.exec(block);
  while (match) {
    values.push(decodeXmlEntities(match[1].trim()));
    match = regex.exec(block);
  }
  return values.filter(Boolean);
}

function parseExternalRss(xml) {
  const itemRegex = /<item\b[\s\S]*?<\/item>/gi;
  const items = [];
  let match = itemRegex.exec(xml);

  while (match) {
    const block = match[0];
    const title = extractXmlTagValue(block, 'title');
    const guidRaw = extractXmlTagValue(block, 'guid');
    const link = extractXmlTagValue(block, 'link') || guidRaw;
    const description = extractXmlTagValue(block, 'description');
    const source = extractXmlTagValue(block, 'source') || extractXmlTagValue(block, 'dc:creator');
    const guid = guidRaw || link || title;
    const pubDateRaw = extractXmlTagValue(block, 'pubDate');
    const categories = extractXmlTagValues(block, 'category');
    const publishedMs = pubDateRaw ? new Date(pubDateRaw).getTime() : NaN;
    const published =
      Number.isFinite(publishedMs) && publishedMs > 0 ? Math.floor(publishedMs / 1000) : Math.floor(Date.now() / 1000);

    items.push({
      id: guid,
      title,
      canonical: [{ href: link }],
      origin: { title: source || 'Source externe' },
      summary: { content: description },
      published,
      categories,
    });

    match = itemRegex.exec(xml);
  }

  if (items.length > 0) {
    return items;
  }

  const entryRegex = /<entry\b[\s\S]*?<\/entry>/gi;
  match = entryRegex.exec(xml);

  while (match) {
    const block = match[0];
    const title = extractXmlTagValue(block, 'title');
    const link = extractXmlTagAttribute(block, 'link', 'href') || extractXmlTagValue(block, 'link');
    const description = extractXmlTagValue(block, 'summary') || extractXmlTagValue(block, 'content');
    const source = extractXmlTagValue(block, 'name') || extractXmlTagValue(block, 'author');
    const guid = extractXmlTagValue(block, 'id') || link || title;
    const pubDateRaw = extractXmlTagValue(block, 'published') || extractXmlTagValue(block, 'updated');
    const categories = extractAtomCategoryTerms(block);
    const publishedMs = pubDateRaw ? new Date(pubDateRaw).getTime() : NaN;
    const published =
      Number.isFinite(publishedMs) && publishedMs > 0 ? Math.floor(publishedMs / 1000) : Math.floor(Date.now() / 1000);

    items.push({
      id: guid,
      title,
      canonical: [{ href: link }],
      origin: { title: source || 'Source externe' },
      summary: { content: description },
      published,
      categories,
    });

    match = entryRegex.exec(xml);
  }

  return items;
}

function dedupeArticles(articles) {
  const byId = new Map();
  const byUrl = new Map();

  for (const article of articles) {
    const existingById = byId.get(article.id);
    if (existingById) {
      existingById.tags = [...new Set([...existingById.tags, ...article.tags])];
      continue;
    }

    if (article.normalizedUrl) {
      const existingByUrl = byUrl.get(article.normalizedUrl);
      if (existingByUrl) {
        existingByUrl.tags = [...new Set([...existingByUrl.tags, ...article.tags])];
        continue;
      }
    }

    byId.set(article.id, article);
    if (article.normalizedUrl) {
      byUrl.set(article.normalizedUrl, article);
    }
  }

  return [...byId.values()].sort(
    (a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime(),
  );
}

async function lireFlux(url) {
  const reponse = await fetch(url, { signal: AbortSignal.timeout(20_000) });
  if (!reponse.ok) throw new Error(`HTTP ${reponse.status}`);
  return parseExternalRss(await reponse.text());
}

/** Lit les flux publics de chaque rubrique ; une rubrique en panne ne bloque pas les autres. */
export async function lireFluxVeille() {
  const errors = [];
  const sections = await Promise.all(
    VEILLE_BLOCKS.map(async ({ key, title, flux }) => {
      let items = [];
      try {
        items = await lireFlux(flux);
        if (items.length === 0) errors.push(`${key}: flux vide`);
      } catch (erreur) {
        errors.push(`${key}: ${erreur?.message || erreur}`);
      }
      return {
        key,
        title,
        articles: dedupeArticles(items.map((item) => normalizeArticle(item, key))),
        live: items.length > 0,
      };
    }),
  );

  return {
    generatedAt: new Date().toISOString(),
    sections,
    errors,
    liveAvailable: sections.some((section) => section.live),
  };
}
