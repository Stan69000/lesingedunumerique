export const SIGNAL_CLAIR = 'https://lesignalclair.fr';
const API = `${SIGNAL_CLAIR}/api/v1/news?theme=cyber-arnaque&lang=fr&limit=50`;
const MAX_AGE_DAYS = 45;
const MIN_ITEMS = 3;

// Le thème « Cyber Arnaque » contient aussi des sujets voisins (jeux vidéo, vie des
// plateformes) et des revues de presse : seuls les titres qui parlent d'une arnaque
// ou de données volées ont leur place dans les alertes.
const SUJET = /arnaqu|escro[cq]|phishing|hame[çc]onn|smishing|vishing|quishing|fraud|usurp|pi[ée]g[ée]|\bfaux\b|\bfausses?\b|donn[ée]es (?:\S+ ){0,3}(?:vol[ée]|expos|menac)|vol de donn[ée]es|fuite de donn[ée]es/i;
const REVUE = /^\W*(?:ep\.?\s?\d|l.expresso|podcast)|\bexpress\s?:|\bépisode\b|#shorts/i;
const MOTS_FRANCAIS = /(?<![\p{L}])(?:le|la|les|des|une|est|dans|pour|qui|sur|avec|par)(?![\p{L}])/giu;

const enFrancais = (texte) => (texte.match(MOTS_FRANCAIS) || []).length >= 3;

function couper(texte, max = 200) {
  const propre = texte.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  if (propre.length <= max) return propre;
  return `${propre.slice(0, max).replace(/\s+\S*$/, '').replace(/[\s,;:.…]+$/, '')}…`;
}

export function versAlertes(stories, maintenant = Date.now()) {
  if (!Array.isArray(stories)) return [];
  return stories
    .filter((s) => typeof s?.title === 'string' && /^[a-z0-9-]+$/.test(s.slug || ''))
    .filter((s) => s.title.length <= 180 && SUJET.test(s.title) && !REVUE.test(s.title))
    .filter((s) => {
      const age = maintenant - Date.parse(s.publishedAt);
      return Number.isFinite(age) && age <= MAX_AGE_DAYS * 86_400_000;
    })
    .map((s) => {
      const resume = couper(String(s.summary || ''));
      const url = `${SIGNAL_CLAIR}/news/${s.slug}`;
      return {
        id: `signal-clair:${s.id || s.slug}`,
        title: s.title.trim(),
        // Un résumé resté en anglais n'aide personne : mieux vaut le titre seul.
        summary: enFrancais(resume) ? resume : '',
        url,
        normalizedUrl: url,
        source: 'Le Signal Clair',
        sourceCount: Number.isInteger(s.sourceCount) && s.sourceCount > 0 ? s.sourceCount : 1,
        publishedAt: new Date(s.publishedAt).toISOString(),
        tags: [],
        enrichment: null,
      };
    })
    .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
}

let enCours;

/** Alertes du Signal Clair, ou null s'il ne répond pas ou n'a presque rien : l'appelant garde alors sa source habituelle. */
export function alertesSignalClair() {
  // Une dizaine de pages et de flux lisent la veille pendant un même build.
  enCours ??= (async () => {
    try {
      const reponse = await fetch(API, { headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(10_000) });
      if (!reponse.ok) throw new Error(`HTTP ${reponse.status}`);
      const alertes = versAlertes((await reponse.json())?.data);
      if (alertes.length < MIN_ITEMS) throw new Error(`${alertes.length} alerte(s) seulement`);
      return alertes;
    } catch (erreur) {
      console.warn(`[veille] Le Signal Clair indisponible, repli sur le flux des arnaques : ${erreur?.message || erreur}`);
      return null;
    }
  })();
  return enCours;
}

export function remplacerArnaques(veille, alertes) {
  if (!alertes) return veille;
  const sections = veille.sections.map((section) =>
    section.key === 'arnaques' ? { ...section, live: true, origine: 'signal-clair', articles: alertes } : section);
  return { ...veille, sections, allArticles: sections.flatMap((section) => section.articles) };
}
