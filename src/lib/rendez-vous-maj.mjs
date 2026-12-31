// Rappel d'agenda de /suis-je-a-jour/. Les heures sont écrites sans fuseau :
// l'agenda garde 18 h toute l'année, été comme hiver.

export const JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
const CODES = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];
const TITRE = 'Vérifier mes mises à jour';
const NOTE = 'Ouvrir les réglages, puis chercher « mise à jour ».';
const DUREE = 15 * 60_000;

const deux = (n) => String(n).padStart(2, '0');

export const lireHeure = (texte) => (/^([01]\d|2[0-3]):[0-5]\d$/.test(texte) ? texte : '18:00').split(':').map(Number);

/** Prochaine date : le jour choisi chaque semaine, ou le premier de ce jour dans le mois. */
export function prochain({ rythme, jour, heure }, maintenant = new Date()) {
  const [h, m] = lireHeure(heure);
  const [a, mois] = [maintenant.getFullYear(), maintenant.getMonth()];
  if (rythme === 'semaine') {
    const ecart = (jour - maintenant.getDay() + 7) % 7;
    const t = new Date(a, mois, maintenant.getDate() + ecart, h, m);
    return t > maintenant ? t : new Date(a, mois, maintenant.getDate() + ecart + 7, h, m);
  }
  for (let k = 0; ; k++) {
    const premier = new Date(a, mois + k, 1).getDay();
    const t = new Date(a, mois + k, 1 + ((jour - premier + 7) % 7), h, m);
    if (t > maintenant) return t;
  }
}

export const heureEnClair = (t) => `${t.getHours()} h${t.getMinutes() ? ` ${deux(t.getMinutes())}` : ''}`;

export const phrase = ({ rythme }, t) =>
  `Rappelle-moi ${rythme === 'semaine' ? `tous les ${JOURS[t.getDay()]}s` : `chaque premier ${JOURS[t.getDay()]} du mois`} à ${heureEnClair(t)} de vérifier mes mises à jour.`;

const horodatage = (t) => `${t.getFullYear()}${deux(t.getMonth() + 1)}${deux(t.getDate())}T${deux(t.getHours())}${deux(t.getMinutes())}00`;

const regle = ({ rythme }, t) => (rythme === 'semaine'
  ? `RRULE:FREQ=WEEKLY;BYDAY=${CODES[t.getDay()]}`
  : `RRULE:FREQ=MONTHLY;BYDAY=1${CODES[t.getDay()]}`);

export function lienGoogle(choix, t, fuseau) {
  const p = new URLSearchParams({
    action: 'TEMPLATE',
    text: TITRE,
    details: NOTE,
    dates: `${horodatage(t)}/${horodatage(new Date(t.getTime() + DUREE))}`,
    recur: regle(choix, t),
  });
  if (fuseau) p.set('ctz', fuseau);
  return `https://calendar.google.com/calendar/render?${p}`;
}

/** Fichier iCalendar (RFC 5545) : du texte seul, sans lien ni pièce jointe. */
export function fichierAgenda(choix, t, { identifiant, maintenant = new Date() }) {
  const texte = (s) => s.replace(/([\\;,])/g, '\\$1');
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Le Singe du Numerique//Suis-je a jour//FR',
    'BEGIN:VEVENT',
    `UID:${identifiant}@lesingedunumerique.fr`,
    `DTSTAMP:${maintenant.toISOString().replace(/[-:]|\.\d+/g, '')}`,
    `DTSTART:${horodatage(t)}`,
    'DURATION:PT15M',
    regle(choix, t),
    `SUMMARY:${texte(TITRE)}`,
    `DESCRIPTION:${texte(NOTE)}`,
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    `DESCRIPTION:${texte(TITRE)}`,
    'TRIGGER:PT0M',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
    '',
  ].join('\r\n');
}

/** Appareil deviné d'après le navigateur, sinon « autre ». iPadOS se présente comme un Mac : l'écran tactile les sépare. */
export function deviner(ua, pointsTactiles = 0) {
  if (/iPhone|iPad/.test(ua) || (/Macintosh/.test(ua) && pointsTactiles > 1)) return 'iphone';
  if (/Android/.test(ua)) return 'android';
  if (/Windows/.test(ua)) return 'windows';
  if (/Macintosh/.test(ua)) return 'mac';
  if (/Linux/.test(ua)) return 'linux';
  return 'autre';
}
