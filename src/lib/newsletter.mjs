/**
 * La Lettre d'Octet, côté site. Les éditions sont écrites par l'admin dans
 * src/data/newsletter/ : du contenu seul, jamais d'information sur un abonné.
 */
const echapper = (texte) => String(texte).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

const EN_LIGNE = /\[([^\]\n]{1,200})\]\((https:\/\/[^\s()]+)\)|\*\*([^*\n]+)\*\*|\*([^*\n]+)\*/g;

export function lienSur(valeur) {
  try {
    const url = new URL(valeur);
    return url.protocol === 'https:' && !url.username && !url.password;
  } catch {
    return false;
  }
}

function ligne(texte) {
  let html = '';
  let dernier = 0;
  for (const m of texte.matchAll(EN_LIGNE)) {
    html += echapper(texte.slice(dernier, m.index));
    if (m[1] !== undefined) html += lienSur(m[2]) ? `<a href="${echapper(m[2])}">${echapper(m[1])}</a>` : echapper(m[0]);
    else if (m[3] !== undefined) html += `<strong>${echapper(m[3])}</strong>`;
    else html += `<em>${echapper(m[4])}</em>`;
    dernier = m.index + m[0].length;
  }
  return html + echapper(texte.slice(dernier));
}

/** Le même Markdown réduit que dans l'e-mail (gras, italique, liens, listes) ; tout HTML est affiché comme du texte. */
export function texteLettre(markdown) {
  let html = '';
  let tampon = [];
  let liste = '';
  const vider = () => {
    if (tampon.length) html += `<p>${ligne(tampon.join(' '))}</p>`;
    tampon = [];
  };
  const fermer = () => {
    if (liste) html += `</${liste}>`;
    liste = '';
  };
  for (const brut of String(markdown ?? '').replace(/\r/g, '').split('\n')) {
    const l = brut.trim();
    const puce = /^(?:[-•]|(\d{1,2})[.)])\s+(.+)$/.exec(l);
    if (puce) {
      vider();
      const type = puce[1] === undefined ? 'ul' : 'ol';
      if (liste !== type) {
        fermer();
        liste = type;
        html += `<${type}>`;
      }
      html += `<li>${ligne(puce[2])}</li>`;
    } else if (!l) vider();
    else {
      fermer();
      tampon.push(l);
    }
  }
  vider();
  fermer();
  return html;
}

export const ADRESSE_EDITION = /^20\d{2}-(?:0[1-9]|1[0-2])(?:-[a-z0-9]{1,20})?$/;

/** Éditions les plus récentes d'abord ; un fichier inattendu arrête la construction du site. */
export function trierEditions(fichiers) {
  return fichiers
    .map((e) => {
      if (e.version !== 1 || !ADRESSE_EDITION.test(e.slug) || !/^\d{4}-\d{2}-\d{2}$/.test(e.date) || !Array.isArray(e.blocks)) {
        throw new Error(`Édition de La Lettre d’Octet invalide : ${e.slug}`);
      }
      return e;
    })
    .sort((a, b) => b.slug.localeCompare(a.slug));
}

export const adresseEdition = (e) => `/newsletter/${e.slug}/`;
export const numero = (e) => `N° ${String(e.number).padStart(2, '0')}`;
export const moisEdition = (e) => {
  const mois = new Date(`${e.slug.slice(0, 7)}-15T12:00:00Z`).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric', timeZone: 'UTC' });
  return mois[0].toUpperCase() + mois.slice(1);
};

/** Origine de l'inscription, transmise par le lien du pied de page ; jamais une valeur libre. */
export const EMPLACEMENTS = ['page', 'accueil', 'footer', 'article', 'bd', 'manga', 'podcast', 'jeu', 'asso', 'archives', 'edition'];
export const emplacement = (valeur, defaut) => (EMPLACEMENTS.includes(valeur) ? valeur : defaut);

/** « jeton~2027-01 » (lien d'une lettre) ou « jeton » seul. */
export function lireFragment(hash) {
  const [jeton = '', campagne = ''] = String(hash).replace(/^#/, '').split('~');
  return { jeton: /^[\w.-]{20,120}$/.test(jeton) ? jeton : '', campagne: ADRESSE_EDITION.test(campagne) ? campagne : '' };
}
