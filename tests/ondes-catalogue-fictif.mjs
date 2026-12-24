/**
 * Catalogue fictif pour les essais : `node tests/ondes-catalogue-fictif.mjs 100 > catalogue.json`,
 * puis `ONDES_CATALOGUE=catalogue.json npm run build`. Aucun vrai titre, aucune vraie parole.
 */
const PUBLICS = ['Primaire', 'Collège', 'Lycée', 'Familles', 'Adultes', 'Seniors'];
const THEMES = ['Les faux messages', 'La vie privée', 'Les mots de passe et les codes', 'Thème d’essai'];
const STYLES = ['Chorale', 'Slam', 'Pop'];

export function catalogueFictif(n) {
  const chansons = Array.from({ length: n }, (_, i) => {
    const k = i + 1;
    const complet = i === 0;
    return {
      id: `essai-${k}`, slug: `titre-d-essai-${k}`, titre: `Titre d’essai ${k}`, interprete: 'Interprète d’essai', style: STYLES[i % 3],
      resume: 'Résumé fictif pour vérifier la mise en page de la rubrique, sur deux ou trois lignes.', reflexe: 'Réflexe fictif, une phrase courte à retenir.',
      publics: [PUBLICS[i % 6], PUBLICS[(i + 3) % 6]], themes: [THEMES[i % 4]], motsCles: ['été', 'œuvre'], ordre: k * 10,
      publieeLe: new Date(Date.UTC(2026, 0, 1) + i * 86400000).toISOString(), duree: 30 + (i * 7) % 200,
      credits: 'Crédits d’essai.', mentionIa: 'Mention IA d’essai.', telechargement: complet,
      paroles: 'Premier vers d’essai\nDeuxième vers d’essai\n\nRefrain d’essai\nEncore un vers <b>échappé</b>\n\nDernière strophe\nFin de l’essai.',
      reperes: complet ? [{ t: 0, texte: 'Premier vers d’essai' }, { t: 5, texte: 'Deuxième vers d’essai' }] : [],
      audio: { fichier: 'essai.mp3', taille: 480000 }, instrumental: complet ? { fichier: 'essai.mp3', taille: 480000 } : null, karaoke: null,
      fiche: complet ? { fichier: 'essai.pdf', taille: 90000 } : null, pochette: null,
      activite: complet ? { titre: 'Activité d’essai', etapes: [{ titre: 'Étape une', texte: 'Texte.' }, { titre: 'Étape deux', texte: 'Texte.' }], adulte: 'Conseil d’essai.' } : null,
      defi: complet ? { gestes: [{ parole: 'Refrain d’essai', geste: 'Lever les bras.', assis: 'Lever les mains.' }], legende: 'Légende d’essai #DéfiOctet' } : null,
      liens: complet ? { youtube: 'aaaaaaaaaaa', spotify: 'https://open.spotify.com/track/essai', apple: '', deezer: '' } : { youtube: '', spotify: '', apple: '', deezer: '' },
      relations: complet ? [{ id: 'podcast:vous-avez-gagne', note: 'Sujet voisin.' }, { id: 'bd:achats-integres-quelques-clics-peuvent-couter-cher', note: '' }, { id: 'blog:n-existe-pas', note: '' }] : [],
    };
  });
  // Une chanson incomplète : le site doit l'ignorer.
  if (n > 1) chansons.push({ ...chansons[0], id: 'sans-mp3', slug: 'titre-sans-mp3', titre: 'Titre sans MP3', audio: undefined });
  return { version: 1, alaune: n ? 'titre-d-essai-1' : null, chansons };
}

if (process.argv[1]?.endsWith('ondes-catalogue-fictif.mjs')) process.stdout.write(JSON.stringify(catalogueFictif(Number(process.argv[2] ?? 4))));
