import { getCollection } from 'astro:content';
import { mainNav, footerNav } from '../config/nav';
import { lexique } from '../lib/lexique';
import { jeux, libelles } from '../lib/jeux';
import { getPublishedBriefs } from '../lib/briefs';
import { getGrands } from '../lib/grands';
import { getFichesPubliees, fichePath } from '../lib/atelier';
import { getPublishedMangas, mangaPath } from '../lib/mangas';
import { resources, formations } from '../lib/exploratoire';
import { chansonPath, chansons } from '../lib/ondes';
import { episodePath, getEpisodes } from '../lib/podcast';

// Mots que les visiteurs tapent et que le libellé du menu ne contient pas.
const RUBRIQUES: Record<string, { description: string; keywords?: string }> = {
  '/numeros-utiles/': { description: 'Arnaque, carte volée, harcèlement, message suspect : qui contacter, situation par situation', keywords: 'aide urgence victime plainte opposition signaler téléphone 17Cyber 3018 33700' },
  '/mes-donnees-ont-fuite/': { description: 'Chercher un organisme touché, et les gestes à faire selon ce qui a fuité', keywords: 'aide victime piratage vol données mot de passe IBAN pièce d’identité entreprise piratée' },
  '/suis-je-a-jour/': { description: 'Téléphone ou ordinateur : vérifier ses mises à jour, et créer un rappel', keywords: 'iPhone iPad Android Windows Mac Linux réglages agenda rappel version' },
  '/ressources/': { description: 'L’Exploratoire d’Octet : des ressources d’autres acteurs, vérifiées par l’association', keywords: 'catalogue médiation externe' },
  '/ressources/proposer/': { description: 'L’Exploratoire d’Octet : suggérer une ressource à l’association', keywords: 'recommander partager' },
  '/ressources/charte/': { description: 'L’Exploratoire d’Octet : comment les ressources sont choisies', keywords: 'critères vérification' },
  '/a-ecouter/': { description: 'Les Ondes d’Octet : tout ce qui s’écoute sur le site', keywords: 'podcast chanson musique audio son écouter' },
  '/atelier/': { description: 'Mode atelier : animer un jeu en classe, en famille ou avec un groupe', keywords: 'animateur enseignant médiateur élèves séance code' },
  '/banane/': { description: 'Le chocoblast d’Octet : prendre en équipe le réflexe de verrouiller son écran', keywords: 'chocoblast verrouiller verrouillage session poste ordinateur bureau télétravail fond d’écran affiche visio raccourci croissants' },
};

export async function GET() {
  const entries: { title: string; description: string; type: string; href: string; keywords: string }[] = [];
  for (const collection of ['blog', 'bd'] as const) {
    for (const post of await getCollection(collection, ({ data }) => !data.draft)) {
      entries.push({ title: post.data.title, description: post.data.description, type: collection === 'blog' ? 'Articles' : 'BD', href: `/${collection}/${post.id}/`, keywords: `${post.data.tags.join(' ')} ${post.body ?? ''}` });
    }
  }
  for (const manga of await getPublishedMangas()) {
    entries.push({ title: manga.data.title, description: manga.data.description, type: 'BD',
      href: mangaPath(manga), keywords: `manga webtoon ${manga.data.tags.join(' ')}` });
  }
  for (const brief of (await getPublishedBriefs()).filter(brief => !brief.data.demo)) {
    entries.push({ title: brief.data.title, description: brief.data.description, type: 'Alertes', href: `/veille/briefs/${brief.id}/`, keywords: brief.data.scams.map(s => s.name).join(' ') });
  }
  for (const d of await getGrands()) entries.push({ title: d.title, description: d.description, type: 'Alertes', href: `/veille/briefs/${d.slug}/`, keywords: d.keywords });
  for (const episode of await getEpisodes()) {
    entries.push({ title: episode.data.title, description: episode.data.description, type: 'Podcast', href: episodePath(episode), keywords: `podcast épisode audio écouter ${episode.body ?? ''}` });
  }
  for (const c of chansons) entries.push({ title: c.titre, description: c.resume, type: 'Chansons', href: chansonPath(c), keywords: `chanson musique audio écouter paroles ${c.motsCles.join(' ')} ${c.themes.join(' ')} ${c.publics.join(' ')} ${c.reflexe} ${c.paroles}` });
  for (const fiche of await getFichesPubliees()) {
    entries.push({ title: fiche.data.title, description: fiche.data.description, type: 'Atelier', href: fichePath(fiche), keywords: `apps script automatisation association ${fiche.data.services.join(' ')} ${fiche.body ?? ''}` });
  }
  for (const item of lexique) entries.push({ title: item.terme, description: item.definition, type: 'Lexique', href: `/lexique/#${item.terme.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}`, keywords: `${item.aussi?.join(' ') ?? ''} ${'recherches' in item ? item.recherches?.join(' ') ?? '' : ''} ${item.situation} ${item.reflexe} ${item.theme}` });
  for (const game of jeux) entries.push({ title: game.name, description: game.description, type: 'Jeux', href: `/sensibilisation/jeux/${game.slug}/`, keywords: `${game.tags.join(' ')} ${libelles(game, 'theme').join(' ')} ${libelles(game, 'public').join(' ')} ${game.ageRange} ${game.bodyMd}` });
  // Type à part : les « Rubriques » sont proposées d'office quand la recherche est vide.
  for (const r of resources) entries.push({ title: r.title, description: r.description, type: 'Exploratoire', href: `/ressources/${r.slug}/`, keywords: `ressource externe ${r.theme} ${r.subtheme} ${r.author} ${r.organization} ${r.format} ${r.audience.join(' ')}` });
  if (formations.length) entries.push({ title: 'Se former avec Octet', description: 'Des formations gratuites sur le numérique, à suivre à votre rythme', type: 'Rubriques', href: '/ressources/formations/', keywords: 'formation cours mooc apprendre parcours gratuit' });
  for (const item of [{ href: '/', label: 'Accueil' }, ...footerNav]) entries.push({ title: item.label, description: RUBRIQUES[item.href]?.description ?? 'Explorer le site', type: 'Rubriques', href: item.href, keywords: `${mainNav.some(n => n.href === item.href) ? 'navigation' : ''} ${RUBRIQUES[item.href]?.keywords ?? ''}`.trim() });
  return new Response(JSON.stringify(entries.filter(e => !/^https?:\/\//.test(e.href))), { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
}
