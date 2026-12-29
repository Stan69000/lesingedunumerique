import { jeux, jeuPath, libelles, taxonomie, enPhrase, type Facette, type Jeu } from './jeux';
import { scenes } from '../data/scenes-jeux';

/**
 * La salle de jeux d'Octet (/sensibilisation/jeux/) : comment le catalogue de
 * l'admin est rangé à l'écran. L'admin reste la source des jeux : un jeu
 * inconnu d'ici est rangé tout seul selon sa durée et son format, avec sa
 * vignette sur l'écran de la borne.
 */

/** Les deux jeux immersifs, en grand en haut de page. */
const VEDETTES = ['la-caisse-fantome', 'les-deux-cotes-du-clic'];

/** Pas des jeux : des outils à utiliser pour soi. */
const OUTILS = ['phrase-de-passe', 'numerique-de-ma-vie', 'dossier-enfant'];

/** Deux jeux très proches partagent une borne ; chacun garde sa page. */
const DUOS: Record<string, { avec: string; bouton: string; boutonAvec: string }> = {
  '60-secondes': { avec: 'signal', bouton: 'Partie express', boutonAvec: 'L’histoire en cinq jours' },
  'vrai-ou-viral': { avec: 'pieces-a-conviction', bouton: 'Partie rapide', boutonAvec: 'Grand débat, avec dossiers' },
};

export type RayonId = 'express' | 'grandes' | 'ensemble';

export const RAYONS: Array<{ id: RayonId; titre: string; texte: string }> = [
  { id: 'express', titre: 'Parties express', texte: 'Moins de 10 minutes, même dans le bus' },
  { id: 'grandes', titre: 'Grandes parties', texte: 'On s’installe, on progresse, on recommence' },
  { id: 'ensemble', titre: 'Autour de la même borne', texte: 'À jouer en groupe, puis à discuter' },
];

/** Rangement et accroches des jeux connus, dans l'ordre d'affichage. */
const FICHES: Record<string, { rayon: RayonId; accroche: string; texte: string; age?: string }> = {
  '60-secondes': { rayon: 'express', accroche: 'Une situation, une décision', texte: 'Un SMS bizarre, une vidéo choquante, une appli trop curieuse : que faites-vous ? Le chrono se désactive.' },
  quizia: { rayon: 'express', accroche: 'Et vous, vous l’utilisez comment ?', texte: 'Sept situations concrètes, aucun jugement : découvrez votre profil et repartez avec trois habitudes à changer.' },
  'arnaque-telephone': { rayon: 'express', accroche: 'Écoutez, repérez, raccrochez', texte: 'Écoutez de faux appels et repérez le moment où quelque chose cloche, ou raccrochez.' },
  'mon-telephone-me-connait': { rayon: 'express', accroche: 'Le portrait que vos applis font de vous', texte: 'Une série de questions sur vos habitudes. À la fin, découvrez ce que votre téléphone sait probablement de vous, avec humour.' },
  'pixel-safe': { rayon: 'grandes', accroche: 'Le grand jeu des bons réflexes', texte: 'Des situations de tous les jours, adaptées au primaire, au collège et au lycée. À jouer en famille.' },
  'l-enquete-de-la-classe': { rayon: 'grandes', accroche: 'Un camarade a besoin d’aide', texte: 'Un camarade reçoit des messages méchants. Menez l’enquête et prenez des décisions : que peut-on faire ?' },
  sentinel: { rayon: 'grandes', accroche: 'Devenez agent, montez en grade', texte: 'Une simulation avec mini-défis : enquêtes, terminal et décisions sous pression.' },
  'attaque-contre-defense': { rayon: 'grandes', accroche: 'Une équipe attaque, l’autre protège', texte: 'Une équipe attaque une petite structure, l’autre la défend, en quatre étapes. Jouable seul contre l’ordinateur.' },
  'vrai-ou-viral': { rayon: 'ensemble', accroche: 'Des affirmations à démêler', texte: 'Des affirmations qui circulent : vrai, faux, ou vrai mais incomplet ? Tranchez vite, ou ouvrez le dossier et débattez.' },
  'crypte-moi-ca': { rayon: 'ensemble', accroche: 'Rendez vos messages illisibles', texte: 'Chiffrez et déchiffrez vos propres messages, puis découvrez comment le chiffrement protège vos échanges.' },
  'qui-controle-internet': { rayon: 'ensemble', accroche: 'Suivez le trajet d’une vidéo', texte: 'Du serveur à votre écran : découvrez qui fait fonctionner, régule ou surveille Internet.' },
};

export type Borne = {
  slug: string;
  nom: string;
  /** Nom sans son sous-titre, pour le fronton de la borne. */
  nomCourt: string;
  accroche: string;
  texte: string;
  age: string;
  duree: string;
  /** Durée de la version principale, sur la borne. */
  dureeCourte: string;
  jouer: string;
  scene: string | null;
  vignette: string | null;
  liens: Array<{ href: string; texte: string }>;
  /** Valeurs sur lesquelles la salle s'allume ou s'éteint. */
  facettes: Record<Facette, string[]>;
};

const parSlug = new Map(jeux.map((j) => [j.slug, j]));
const union = (...listes: string[][]) => [...new Set(listes.flat())];

/** « 18 h 42 — La caisse fantôme » et « Attaque contre défense : l'exercice cyber » sans ce qui les précise. */
const court = (nom: string) => nom.replace(/^\d+ h \d+ — /, '').split(/\s:\s/)[0];

const duoDe = (slug: string) => {
  const duo = DUOS[slug];
  const avec = duo && parSlug.get(duo.avec);
  return duo && avec && parSlug.has(slug) ? { ...duo, avec } : null;
};

function borne(jeu: Jeu): Borne {
  const fiche = FICHES[jeu.slug];
  const duo = duoDe(jeu.slug);
  const modes = duo ? [jeu, duo.avec] : [jeu];
  const formats = union(...modes.map((m) => m.formats));
  return {
    slug: jeu.slug,
    nom: jeu.name,
    nomCourt: court(jeu.name),
    accroche: fiche?.accroche ?? '',
    texte: fiche?.texte ?? jeu.description,
    age: jeu.ageRange,
    duree: union(...modes.map((m) => libelles(m, 'duree'))).join(' ou ').replace(/ ou (\p{Lu})/u, (m) => m.toLowerCase()),
    dureeCourte: libelles(jeu, 'duree')[0] ?? '',
    jouer: enPhrase(taxonomie.formats.filter((o) => formats.includes(o.key)).map((o) => o.label)),
    scene: scenes[jeu.slug] ?? null,
    vignette: jeu.cover,
    liens: duo
      ? [{ href: jeuPath(jeu.slug), texte: duo.bouton }, { href: jeuPath(duo.avec.slug), texte: duo.boutonAvec }]
      : [{ href: jeuPath(jeu.slug), texte: 'Jouer' }],
    facettes: {
      public: union(...modes.map((m) => m.audiences)),
      format: formats,
      theme: union(...modes.map((m) => m.themes)),
      duree: union(...modes.map((m) => (m.duration ? [m.duration] : []))),
    },
  };
}

const seconds = new Set(Object.keys(DUOS).flatMap((slug) => duoDe(slug)?.avec.slug ?? []));
const trouver = (slugs: string[]) => slugs.flatMap((slug) => parSlug.get(slug) ?? []);

export const vedettes = trouver(VEDETTES).map(borne);
export const outils = trouver(OUTILS).map(borne);

function rayonDe(jeu: Jeu): RayonId {
  if (FICHES[jeu.slug]) return FICHES[jeu.slug].rayon;
  if (jeu.formats.length > 0 && !jeu.formats.includes('solo')) return 'ensemble';
  return jeu.duration === 'court' ? 'express' : 'grandes';
}

const ordre = Object.keys(FICHES);
const rang = (slug: string) => (ordre.includes(slug) ? ordre.indexOf(slug) : ordre.length);
const enSalle = jeux
  .filter((j) => !VEDETTES.includes(j.slug) && !OUTILS.includes(j.slug) && !seconds.has(j.slug))
  .sort((a, b) => rang(a.slug) - rang(b.slug));

export const rayons = RAYONS.map((rayon) => ({
  ...rayon,
  bornes: enSalle.filter((j) => rayonDe(j) === rayon.id).map(borne),
})).filter((r) => r.bornes.length > 0);

const jouables = [...vedettes, ...rayons.flatMap((r) => r.bornes)];

/** Un jeu en deux versions compte une fois, les outils à part. */
export const nombreDeJeux = jouables.length;

/** L'autre version d'un jeu en deux versions, pour sa page. */
export function autreVersion(slug: string): { href: string; nom: string } | null {
  for (const premier of Object.keys(DUOS)) {
    const duo = duoDe(premier);
    if (!duo) continue;
    if (slug === premier) return { href: jeuPath(duo.avec.slug), nom: duo.avec.name };
    if (slug === duo.avec.slug) return { href: jeuPath(premier), nom: parSlug.get(premier)!.name };
  }
  return null;
}

const TEINTES: Record<RayonId, string> = { express: '#ff8a5c', grandes: '#ffd166', ensemble: '#5bbcff' };
const IMAGES_VEDETTES: Record<string, string> = {
  'la-caisse-fantome': '/jeux/salle/vue-centre.webp',
  'les-deux-cotes-du-clic': '/jeux/salle/lyon.webp',
};

/** L'écran d'un jeu tel qu'on le voit dans la salle, pour le choix du jeu en atelier. */
export function ecranDe(jeu: Jeu): { nomCourt: string; scene: string | null; image: string | null; teinte: string } {
  const teinte = VEDETTES.includes(jeu.slug) ? '#2dd4bf' : OUTILS.includes(jeu.slug) ? '#8fd3ff' : TEINTES[rayonDe(jeu)];
  const image = IMAGES_VEDETTES[jeu.slug] ?? jeu.cover;
  return { nomCourt: court(jeu.name), scene: IMAGES_VEDETTES[jeu.slug] ? null : scenes[jeu.slug] ?? null, image, teinte };
}
