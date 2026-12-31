// Page des décryptages : les arnaques déjà expliquées, rangées par piège.
// Tout vient des numéros publiés. Une arnaque nouvelle apparaît donc seule ;
// `src/data/pieges.json` ne sert qu'à affiner (thème, mots de recherche, regroupement).

export const normaliser = (texte) => texte.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

export const themeDe = (id, themes) => {
  const mots = new Set(id.split('-'));
  return themes.find((t) => t.mots.some((m) => mots.has(m)))?.nom ?? '';
};

/**
 * Une entrée par piège, du plus récemment expliqué au plus ancien.
 * @param {{ id: string, date: Date, demo: boolean, scams: { id: string, name: string, texte?: string }[] }[]} editions
 */
export function rassembler(editions, regles) {
  const pieges = new Map();
  const triees = [...editions].sort((a, b) => Number(a.demo) - Number(b.demo) || b.date - a.date);
  for (const edition of triees) {
    for (const scam of edition.scams) {
      const id = regles.memePiege[scam.id] ?? scam.id;
      const parution = { href: `/veille/briefs/${edition.id}/#${scam.id}`, date: edition.date, demo: edition.demo };
      const connu = pieges.get(id);
      if (connu) {
        if (!edition.demo) connu.parutions.push(parution);
        continue;
      }
      pieges.set(id, {
        id,
        nom: (regles.noms[id] ?? scam.name).replace(/'/g, '’'),
        theme: themeDe(id, regles.themes),
        mots: regles.motsEnPlus[id] ?? '',
        texte: scam.texte ?? '',
        parutions: [parution],
      });
    }
  }
  return [...pieges.values()];
}

const racines = (recherche) => normaliser(recherche).split(' ').filter((m) => m.length > 1 && !VIDES.has(m))
  .map((m) => (m.length > 3 ? m.replace(/[sx]$/, '') : m));
const VIDES = new Set(['un', 'une', 'le', 'la', 'les', 'de', 'des', 'du', 'mon', 'ma', 'mes', 'et', 'on', 'me', 'je', 'ai', 'recu', 'faux', 'fausse', 'arnaque', 'au', 'aux', 'en', 'pour', 'sur', 'par', 'message']);

/**
 * Indices des pièges qui répondent à la recherche. Le nom et les mots choisis
 * passent d'abord ; le texte du numéro ne sert que s'ils ne donnent rien.
 * @param {{ cle: string, texte: string, theme: string }[]} pieges `cle` et `texte` déjà normalisés
 */
export function chercher(pieges, recherche, theme = '') {
  const mots = racines(recherche);
  const garder = (champ) => pieges.flatMap((p, i) => ((!theme || p.theme === theme)
    && mots.every((m) => ` ${p[champ]}`.includes(` ${m}`)) ? [i] : []));
  const directs = garder('cle');
  return directs.length || !mots.length ? directs : garder('texte');
}

const ENTITES = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': '’' };
// Tout « < » disparaît, même celui d'une balise jamais fermée.
const sansBalises = (html) => html.split('<').map((bout, i) => (i ? bout.slice(bout.indexOf('>') + 1) : bout)).join('');
export const enTexte = (html = '') => sansBalises(html).replace(/&(?:amp|lt|gt|quot|#39);/g, (e) => ENTITES[e]).trim();

/** Premières phrases entières, jusqu'à dépasser `minimum` caractères. */
export function extrait(html, minimum = 0) {
  const phrases = enTexte(html).split(/(?<=[.!?…])\s+(?=[A-ZÀ-Ý«])/);
  let texte = phrases.shift() ?? '';
  while (texte.length < minimum && phrases.length) texte += ` ${phrases.shift()}`;
  return texte;
}
