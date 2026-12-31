// Recherche et chiffres de /mes-donnees-ont-fuite/, à partir de la liste
// relayée par public/fuites-calendrier.php. Tout se passe dans le navigateur.

/** Du plus urgent au moins urgent : l'ordre dans lequel les gestes s'affichent. */
export const URGENCE = ['carte', 'mot-de-passe', 'iban', 'identite', 'sante', 'contact'];

export const normaliser = (texte) =>
  String(texte).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

/** Incidents dont un mot du nom commence comme la recherche. Le nom exact d'abord. */
export function chercher(incidents, saisie) {
  const q = normaliser(saisie);
  if (q.length < 2) return [];
  const colle = q.replaceAll(' ', '');
  return incidents
    .map((incident) => ({ incident, nom: normaliser(incident.nom) }))
    .filter(({ nom }) => ` ${nom}`.includes(` ${q}`) || (colle.length > 3 && nom.replaceAll(' ', '').startsWith(colle)))
    .sort((a, b) => Number(b.nom === q) - Number(a.nom === q))
    .map(({ incident }) => incident);
}

/** Une simple revendication de pirates ne prouve rien : aucune donnée n'est cochée. */
export const donneesCitees = (incident) => (incident.statut === 'revendique' ? [] : incident.donnees);

const ILLISIBLE = 'Liste des fuites illisible';

export function lireListe(json) {
  if (!json || !/^\d{4}-\d{2}-\d{2}$/.test(json.depuis) || !Number.isInteger(json.maj) || !Array.isArray(json.incidents) || !json.incidents.length) {
    throw new Error(ILLISIBLE);
  }
  return json;
}

const moisPrecedent = (mois) => {
  const [a, m] = mois.split('-').map(Number);
  return m === 1 ? `${a - 1}-12` : `${a}-${String(m - 1).padStart(2, '0')}`;
};

export const MIN_FUITES = 30;

/**
 * Part des fuites confirmées qui contiennent chaque information, sur le dernier
 * mois complet. Null s'il y a trop peu de fuites pour en tirer un pourcentage.
 */
export function chiffresDuMois({ depuis, incidents }, aujourdhui) {
  let mois = moisPrecedent(aujourdhui.slice(0, 7));
  // Le mois où la liste commence est incomplet : prendre alors le mois en cours.
  if (depuis > `${mois}-01`) mois = aujourdhui.slice(0, 7);
  const fuites = incidents.filter((i) => i.jour.startsWith(mois) && i.statut === 'confirme' && i.connu);
  if (fuites.length < MIN_FUITES) return null;
  const part = (test) => Math.round((fuites.filter(test).length / fuites.length) * 100);
  return {
    mois,
    total: fuites.length,
    parts: { nom: part((i) => i.identite), ...Object.fromEntries(URGENCE.map((id) => [id, part((i) => i.donnees.includes(id))])) },
  };
}
