import { getGrands } from '../lib/grands';
import { getArticlesDeFond } from '../lib/articles-de-fond';
import { getPlanches, planchePath } from '../lib/bd';
import { jeux, jeuPath } from '../lib/jeux';
import { associationProjects } from '../config/projects';
import { siteSettings } from '../config/site';
import { podcastSettings } from '../config/podcast';
import { dureeLisible, episodePath, getEpisodes } from '../lib/podcast';
import { POINT_DU_JOUR_APPLE, POINT_DU_JOUR_SPOTIFY, POINT_DU_JOUR_URL } from '../lib/point-du-jour.mjs';
import { chansonPath, chansons } from '../lib/ondes';
import { contes, lireConte } from '../lib/contes';
import { getPublishedMangas, mangaPath } from '../lib/mangas';
import { inscriptionsOuvertes } from '../config/newsletter';
import { editions } from '../lib/newsletter-editions';
import { adresseEdition } from '../lib/newsletter.mjs';
import { AVENT_HREF } from '../config/avent';
import { resources as exploratoire, byline } from '../lib/exploratoire';

const url = (path: string) => new URL(path, siteSettings.siteUrl).toString();
const uneLigne = (text: string) => text.replace(/\s+/g, ' ').trim();
const lien = (titre: string, href: string, texte: string) => `- [${uneLigne(titre)}](${href}): ${uneLigne(texte)}`;

export async function GET() {
  const articles = await getArticlesDeFond();
  const planches = await getPlanches();
  const episodes = await getEpisodes();
  const mangas = await getPublishedMangas();
  const grands = await getGrands();
  const { apple, spotify } = podcastSettings.plateformes;
  const signalClair = associationProjects.find((project) => project.id === 'signal-clair');
  const astroA11y = associationProjects.find((project) => project.id === 'astro-a11y');

  const body = `# Le Singe Du Numérique

> Association loi 1901 qui aide chacun à mieux comprendre, utiliser et s’approprier le numérique : guides, BD, contes illustrés, podcast, chansons, alertes arnaques, jeux de sensibilisation, lexique et outils libres. Ton bienveillant, sans jugement, contenus vérifiés.

Numéro RNA : W692012226. La mascotte de l’association s’appelle Octet. Les ressources du site sont gratuites.

## Articles de fond

${articles.map((post) => lien(post.data.title, url(`/blog/${post.id}/`), post.data.description)).join('\n')}
- [Tous les articles et guides](${url('/blog/')})

## Alertes arnaques

- [Alertes arnaques et fuites de données](${url('/veille/')}): alertes publiées par d’autres sites (médias, organismes officiels, sites spécialisés), rassemblées automatiquement, avec les numéros officiels utiles.
- [Les décryptages d’Octet](${url('/veille/briefs/')}): chaque dimanche, les arnaques de la semaine expliquées simplement, avec les réflexes pour les reconnaître et les sources.
${grands.map((d) => lien(d.title, url(`/veille/briefs/${d.slug}/`), d.description)).join('\n')}
${signalClair ? lien(signalClair.name, signalClair.href, `veille arnaques et cybersécurité de l’association. ${signalClair.description}`) : ''}

## Podcast

Le podcast d’Octet (« ${podcastSettings.title} ») : de courtes histoires audio, d’une à trois minutes, pour vivre une arnaque de l’intérieur et repartir avec le bon réflexe. Histoires fictives, sujets choisis et vérifiés par l’association, scénarios écrits avec l’aide de l’IA, voix générées par IA. Chaque épisode a sa transcription. Tous les épisodes sont sur le site ; sur les plateformes, un nouvel épisode sort chaque jeudi.

- [À écouter](${url('/a-ecouter/')}): tout ce qui s’écoute sur le site, au même endroit.
- [Le podcast d’Octet](${url('/podcast/')}): tous les épisodes, à écouter sur le site avec leur transcription.
- [Flux RSS du podcast](${url(podcastSettings.feedPath)})
${apple ? `- [Le podcast d’Octet sur Apple Podcasts](${apple})` : ''}
${spotify ? `- [Le podcast d’Octet sur Spotify](${spotify})` : ''}
- [Le podcast d’Octet sur YouTube](${podcastSettings.youtube})
${episodes.map((e) => lien(e.data.title, url(episodePath(e)), `${e.data.description} (${dureeLisible(e.data.duree)}, transcription incluse)`)).join('\n')}
- [Le point du jour du Signal Clair](${POINT_DU_JOUR_URL}): l’actualité du numérique et des arnaques, chaque matin du lundi au samedi, en quelques minutes à deux voix. Texte écrit par une IA à partir des sujets publiés, voix générées par IA.
- [Le point du jour sur Apple Podcasts](${POINT_DU_JOUR_APPLE})
- [Le point du jour sur Spotify](${POINT_DU_JOUR_SPOTIFY})

${chansons.length ? `## Chansons

Les chansons d’Octet : de la musique pour garder les bons réflexes en ligne, avec paroles et activités. Musiques et voix générées par IA, paroles travaillées et relues par l’association. Écoute gratuite sur le site.

${chansons.map((c) => lien(c.titre, url(chansonPath(c)), `${c.resume} (${dureeLisible(c.duree)}, paroles incluses)`)).join('\n')}
- [Toutes les chansons](${url('/chansons/')})
` : ''}
## Jeux de sensibilisation

Jeux gratuits, sans compte, qui se jouent dans le navigateur.

${jeux.map((jeu) => lien(jeu.name, url(jeuPath(jeu.slug)), jeu.description || jeu.seoDescription)).join('\n')}
- [Tous les jeux](${url('/sensibilisation/jeux/')})
- [Mode atelier](${url('/atelier/')}): animer une séance en groupe avec un jeu, grâce à un code temporaire et une synthèse anonyme. Gratuit, sans compte, sans nom.
- [Banané !](${url('/banane/')}): le chocoblast d’Octet, pour prendre en équipe le réflexe de verrouiller son écran, avec raccourcis par système, règles du jeu, fonds d’écran, affiche et cartes à imprimer.

## BD

Les BD d’Octet : une nouvelle planche chaque lundi pour comprendre le numérique sans jargon. Chaque planche est transcrite en texte.

${planches.map((planche) => `- [${uneLigne(planche.data.title)}](${url(planchePath(planche))})`).join('\n')}
- [Toutes les BD](${url('/bd/')})
${mangas.length ? `\nMangas d’Octet, à lire dans le navigateur :\n\n${mangas.map((m) => lien(m.data.title, url(mangaPath(m)), m.data.description ?? '')).join('\n')}` : ''}

## Contes

Les livres d’Octet (« ${lireConte(contes[0].id).collection} ») : des contes illustrés et interactifs à lire en ligne, gratuitement, en version livre ou lecture facile.

${contes.map((c) => { const conte = lireConte(c.id); return lien(conte.titre, url(c.path), `${conte.tome}. ${conte.accroche} ${conte.public}.`); }).join('\n')}
- [Tous les livres](${url('/livres/')})

## Outils

- [Le Regard d’Octet](${url('/outils/regard-octet/')}): accompagnement éditorial indépendant (phase pilote) pour rendre un contenu numérique plus clair, utile et accessible. Rapport confidentiel avec preuves, plan d’action et exemples avant/après. Ni certification RGAA, ni avis juridique, ni garantie de référencement.
- [Méthodologie du Regard d’Octet](${url('/outils/regard-octet/methodologie/')}): grille de lecture, quatre types de constats (observation, mesure, appréciation, point à vérifier), outils, place de l’IA, relecture humaine, confidentialité et limites.
- [La Boussole d’Octet](${url('/outils/boussole/')}): pré-audit SEO et GEO gratuit d’une page publique, avec explications et plan d’action.
- [RGAA Audit](${url('/outils/rgaa-audit/')}): pré-audit d’accessibilité RGAA 4.1.2 open source (extension Chrome et ligne de commande), développé par l’association.
- [Les 13 thèmes du RGAA en clair](${url('/outils/rgaa-audit/criteres/')}): la question à se poser pour chaque thème, et ce que RGAA Audit sait vérifier parmi les 106 critères.
${astroA11y ? lien(astroA11y.name, url(astroA11y.href), astroA11y.description) : ''}
- [L’atelier d’Octet](${url('/outils/atelier/')}): fiches pas à pas pour automatiser les tâches d’une association sans être développeur.
- [Tous nos outils](${url('/outils/')})

## L’Exploratoire d’Octet

Ressources pédagogiques d’autres acteurs de la médiation numérique, vérifiées par une personne de l’association selon six critères (fiabilité, intérêt pédagogique, accessibilité, vie privée, transparence commerciale, valeurs). Elles restent sous la responsabilité de leurs éditeurs.

${exploratoire.map((r) => lien(r.title, url(`/ressources/${r.slug}/`), `${r.description} (${r.format}, ${byline(r)}, ${r.access.toLowerCase()}, vérifiée le ${r.checkedAt})`)).join('\n')}
- [Toutes les ressources de l’Exploratoire](${url('/ressources/')})
- [Charte de sélection](${url('/ressources/charte/')})
- [Proposer une ressource](${url('/ressources/proposer/')})

## Ressources

- [Lexique du numérique](${url('/lexique/')})
- [Numéros utiles](${url('/numeros-utiles/')}): les numéros et services officiels à contacter en France après une arnaque, un vol de carte bancaire, un piratage, un harcèlement ou un vol de téléphone.
- [Mes données ont fuité : que faire ?](${url('/mes-donnees-ont-fuite/')}): rechercher un organisme touché par une fuite de données, et les gestes à faire selon ce qui a fuité (coordonnées, mot de passe, IBAN, carte bancaire, pièce d’identité, données de santé).
- [Suis-je à jour ?](${url('/suis-je-a-jour/')}): où vérifier les mises à jour d’un iPhone, d’un Android, de Windows, d’un Mac ou de Linux, que faire selon la réponse, et comment créer un rappel dans son agenda.
- [Le calendrier de l’Avent d’Octet](${url(AVENT_HREF)}): en décembre, une case par jour avec un petit défi numérique à faire en famille.

${inscriptionsOuvertes || editions.length ? `## La Lettre d’Octet

La newsletter mensuelle et gratuite de l’association : « Un peu de numérique, beaucoup de bon sens. »

- [S’inscrire à La Lettre d’Octet](${url('/newsletter/')})
${editions.map((e) => lien(e.title, url(adresseEdition(e)), e.description)).join('\n')}
` : ''}
## L’association

- [Présentation](${url('/asso/')})
- [Faire un don](${url('/don/')}): don du montant de son choix, via HelloAsso. Pas de reçu fiscal pour le moment.
- [Rejoindre l’association](${url('/adhesion/')}): les adhésions ne sont pas encore ouvertes ; comment être prévenu et aider dès maintenant.
- [Presse et partenaires](${url('/presse/')}): présentation de l’association, faits utiles, sujets, logos, captures et bannières à reprendre.
- [Accessibilité du site](${url('/accessibilite/')}) et [journal des améliorations](${url('/accessibilite/suivi/')})
- [Flux RSS](${url('/flux/')}): articles, BD, podcast et veille, à suivre dans un lecteur de flux.
- [Mesure d’audience](${url('/statistiques/')}): ce que le site mesure, ce qu’il ne mesure pas, et comment s’en exclure.
- [Contact](${url('/contact/')})
- [Plan du site](${url('/plan-du-site/')})
`;

  return new Response(body.replace(/\n{3,}/g, '\n\n'), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
}
