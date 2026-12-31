import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const blog = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/blog' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    pubDate: z.coerce.date(),
    rubrique: z.enum(['Articles', 'Veille', 'Technos']),
    tags: z.array(z.string()),
    author: z.string().optional(),
    draft: z.boolean().optional().default(false),
    featured: z.boolean().optional().default(false),
    // Champs SEO optionnels, renseignés depuis l'admin.
    seoTitle: z.string().optional(),
    image: z.string().optional(),
    imageAlt: z.string().optional(),
    updatedDate: z.coerce.date().optional(),
  }).refine((post) => !post.image || Boolean(post.imageAlt?.trim()), {
    message: 'Une image de partage doit avoir un texte alternatif.', path: ['imageAlt'],
  }),
});

// Les planches BD d'Octet. Le corps Markdown porte la transcription textuelle
// de la planche : c'est le seul contenu lisible par un lecteur d'écran ou un
// moteur de recherche, une image seule n'en offrant aucun.
const bd = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/bd' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    pubDate: z.coerce.date(),
    saison: z.number().int().min(1).default(1),
    numero: z.number().int().min(1),
    horsSerie: z.boolean().default(false),
    planche: z.string(),
    plancheAlt: z.string(),
    // Dimensions de la planche : évitent le décalage de mise en page au
    // chargement. Optionnelles pour tolérer une planche ajoutée à la main.
    plancheWidth: z.number().int().positive().optional(),
    plancheHeight: z.number().int().positive().optional(),
    tags: z.array(z.string()).default([]),
    author: z.string().optional(),
    draft: z.boolean().optional().default(false),
  }),
});

const briefs = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/briefs' }),
  schema: z.object({
    title: z.string().min(1),
    description: z.string().min(1),
    pubDate: z.coerce.date(),
    periodStart: z.coerce.date(),
    periodEnd: z.coerce.date(),
    type: z.enum(['weekly', 'monthly', 'evergreen']).default('weekly'),
    draft: z.boolean().default(true),
    demo: z.boolean().default(false),
    scams: z.array(z.object({ id: z.string().regex(/^[a-z0-9-]+$/), name: z.string().min(1) })).min(1),
    sources: z.array(z.object({ title: z.string().min(1), url: z.string().url().startsWith('https://') })).min(1),
  }).refine((brief) => brief.periodStart <= brief.periodEnd, {
    message: 'La fin de période doit suivre son début.', path: ['periodEnd'],
  }),
});

// L'atelier d'Octet : automatisations Google Apps Script pour les associations.
// Une fiche est soit un tuto « Premiers pas », soit une recette rangée sur une
// étagère. Le script d'une recette vit à côté, dans `<slug>.gs`, et s'insère
// dans le texte à l'emplacement du marqueur `<!-- script -->`.
// Règle éditoriale : rien n'est publié sans avoir été vérifié par un humain
// (script testé sur un vrai compte, texte relu) ; `verifieLe` en garde la trace.
// Cycle piloté depuis l'admin (Admin-Sites-Astro, module Atelier) :
// brouillon → vérifiée (`verifieLe`) → programmée (`publierLe`) → publiée
// (`draft: false`, `pubDate` = jour de publication).
const atelier = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/atelier' }),
  schema: z.object({
    kind: z.enum(['premiers-pas', 'recette']),
    title: z.string().min(1),
    description: z.string().min(1),
    pubDate: z.coerce.date(),
    updatedDate: z.coerce.date().optional(),
    verifieLe: z.coerce.date().optional(),
    publierLe: z.coerce.date().optional(),
    // Empreinte du script vérifié : l'admin bloque la publication s'il a changé depuis.
    empreinteScript: z.string().optional(),
    draft: z.boolean().default(true),
    ordre: z.number().int().min(1).optional(),
    etagere: z.enum(['adherents', 'evenements', 'communication', 'tresorerie', 'securite']).optional(),
    niveau: z.number().int().min(1).max(3).default(1),
    duree: z.string().optional(),
    services: z.array(z.enum(['Sheets', 'Forms', 'Gmail', 'Agenda', 'Drive', 'Docs'])).default([]),
    declencheur: z.string().optional(),
    compteGratuit: z.string().optional(),
    donnees: z.enum(['aucune', 'contacts', 'sensibles']).optional(),
    autorisations: z.array(z.object({ droit: z.string().min(1), pourquoi: z.string().min(1) })).default([]),
    sources: z.array(z.object({ title: z.string().min(1), url: z.string().url().startsWith('https://') })).default([]),
  }).refine((fiche) => fiche.draft || Boolean(fiche.verifieLe), {
    message: 'Une fiche publiée doit avoir été vérifiée par un humain (verifieLe).', path: ['verifieLe'],
  }).refine((fiche) => !fiche.publierLe || (fiche.draft && Boolean(fiche.verifieLe)), {
    message: 'Seule une fiche vérifiée et pas encore publiée peut être programmée.', path: ['publierLe'],
  }).refine((fiche) => fiche.kind !== 'recette' || (fiche.etagere && fiche.donnees && fiche.autorisations.length > 0), {
    message: 'Une recette précise son étagère, les données touchées et ses autorisations.', path: ['etagere'],
  }).refine((fiche) => fiche.kind !== 'premiers-pas' || fiche.ordre, {
    message: 'Un tuto « Premiers pas » a un ordre de lecture.', path: ['ordre'],
  }),
});

const mangaText = z.string().trim().min(1);
const mangaImage = z.object({
  src: z.string().regex(/^\/bd\/mangas\/[a-z0-9-]+\/[a-z0-9-]+\.webp$/),
  alt: mangaText,
  width: z.number().int().positive(),
  height: z.number().int().positive(),
});
const mangaBlock = z.discriminatedUnion('type', [
  z.object({ type: z.literal('scene'), text: mangaText }),
  mangaImage.extend({ type: z.literal('case') }),
  z.object({
    type: z.literal('bulle'), personnage: mangaText, text: mangaText,
    cote: z.enum(['gauche', 'droite']),
  }),
  z.object({
    type: z.literal('message'), format: z.enum(['vocal', 'sms', 'appel', 'fichier', 'notification']),
    expediteur: mangaText, text: mangaText,
  }),
  z.object({
    type: z.literal('regard-octet'), question: mangaText, conseil: mangaText,
    source: z.object({ titre: mangaText, url: z.string().url().startsWith('https://') }),
  }),
]);

const mangas = defineCollection({
  loader: glob({ pattern: '*.json', base: './src/content/mangas' }),
  schema: z.object({
    title: mangaText,
    description: mangaText,
    pubDate: z.coerce.date(),
    tags: z.array(mangaText).default([]),
    draft: z.boolean().default(true),
    cover: mangaImage,
    pdf: z.string().regex(/^\/bd\/mangas\/[a-z0-9-]+\/[a-z0-9-]+\.pdf$/).optional(),
    elements: z.array(mangaBlock).min(1),
  }).refine((manga) => manga.elements.some((block) => block.type === 'case'), {
    message: 'Un manga doit contenir au moins une case.', path: ['elements'],
  }),
});

// Le podcast d'Octet. Tout le catalogue est visible sur le site dès sa mise en
// ligne ; `sortie` ne règle que l'apparition dans le flux des plateformes
// (Apple Podcasts, Spotify), le site se reconstruisant plusieurs fois par jour.
// `numero` sert d'identifiant stable dans le flux : ne jamais le réattribuer.
// `ordre` décide de l'affichage sur le site, numéros jamais montrés.
// Le corps Markdown porte la transcription intégrale.
const podcast = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/podcast' }),
  schema: z.object({
    title: z.string().min(1),
    description: z.string().min(1),
    numero: z.number().int().min(1),
    ordre: z.number().int().min(1),
    noel: z.boolean().default(false),
    audio: z.string().regex(/^\/podcast\/audio\/[a-z0-9-]+\.mp3$/),
    audioBytes: z.number().int().positive(),
    duree: z.number().int().positive(),
    sortie: z.coerce.date(),
    bd: z.string().regex(/^[a-z0-9-]+$/).optional(),
    manga: z.string().regex(/^[a-z0-9-]+$/).optional(),
    // Filtres de la page « À écouter », sans effet sur le flux des plateformes.
    themes: z.array(z.string().min(1)).default([]),
    publics: z.array(z.enum(['Primaire', 'Collège', 'Lycée', 'Familles', 'Adultes', 'Seniors'])).default([]),
    carnet: z.string().min(1),
    defi: z.string().min(1),
    draft: z.boolean().default(false),
  }),
});

// Le grand décryptage du mois, écrit par l'admin après relecture : une page par
// fichier. Un texte manquant ou une source sans https fait échouer le build.
const phrase = z.string().trim().min(1);
const deuxLectures = z.object({ public: phrase, junior: phrase });
const paragraphes = z.array(phrase).min(1);
const questions = z.array(z.object({
  question: phrase,
  choix: z.array(phrase).min(2).max(4),
  bonne: z.number().int().min(0),
  pourquoi: phrase,
}).refine((q) => q.bonne < q.choix.length, { message: 'La bonne réponse ne figure pas dans les choix.', path: ['bonne'] })).min(1);
const mensuels = defineCollection({
  loader: glob({ pattern: '*.json', base: './src/content/mensuels' }),
  schema: z.object({
    title: phrase,
    description: phrase,
    pubDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    keywords: z.string().default(''),
    accroche: phrase,
    octet: z.enum(['explique', 'ecoute', 'loupe']),
    actualite: z.object({ titre: phrase, date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), href: z.string().startsWith('https://lesignalclair.fr/') }).nullable(),
    chapeau: deuxLectures,
    essentiel: z.object({ public: paragraphes, junior: paragraphes }),
    comprendre: z.object({
      titrePublic: phrase, titreJunior: phrase, public: paragraphes, junior: paragraphes,
      questions: z.array(z.object({ question: phrase, reponse: phrase })),
    }),
    notion: z.object({ titre: phrase, public: paragraphes, junior: paragraphes }),
    situations: z.array(z.object({ public: phrase, junior: phrase, geste: phrase, conseilPublic: phrase, conseilJunior: phrase, urgent: z.boolean() })).min(1),
    proteger: z.object({
      gestes: z.array(z.object({ titre: phrase, texte: phrase })).min(1),
      junior: paragraphes,
      idees: z.array(z.object({ idee: phrase, reponse: phrase })),
    }),
    etapes: z.object({ titre: phrase, liste: z.array(phrase).min(3).max(6), conclusion: phrase }),
    quiz: z.object({ public: questions, junior: questions }),
    suite: z.array(z.object({ href: z.string().startsWith('/'), titre: phrase, texte: z.string() })),
    sources: z.array(z.object({ titre: phrase, url: z.string().url().startsWith('https://'), note: z.string() })).min(1),
  }),
});

export const collections = { blog, bd, briefs, atelier, mangas, mensuels, podcast };
