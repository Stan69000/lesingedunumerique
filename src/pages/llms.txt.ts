import { getArticlesDeFond } from '../lib/articles-de-fond';
import { getPlanches, planchePath } from '../lib/bd';
import { jeux, jeuPath } from '../lib/jeux';
import { associationProjects } from '../config/projects';
import { siteSettings } from '../config/site';

const url = (path: string) => new URL(path, siteSettings.siteUrl).toString();
const uneLigne = (text: string) => text.replace(/\s+/g, ' ').trim();
const lien = (titre: string, href: string, texte: string) => `- [${uneLigne(titre)}](${href}): ${uneLigne(texte)}`;

export async function GET() {
  const articles = await getArticlesDeFond();
  const planches = await getPlanches();
  const signalClair = associationProjects.find((project) => project.id === 'signal-clair');
  const astroA11y = associationProjects.find((project) => project.id === 'astro-a11y');

  const body = `# Le Singe Du Numérique

> Association loi 1901 qui aide chacun à mieux comprendre, utiliser et s’approprier le numérique : guides, BD, alertes arnaques, jeux de sensibilisation, lexique et outils libres. Ton bienveillant, sans jugement, contenus vérifiés.

Numéro RNA : W692012226. La mascotte de l’association s’appelle Octet. Les ressources du site sont gratuites.

## Articles de fond

${articles.map((post) => lien(post.data.title, url(`/blog/${post.id}/`), post.data.description)).join('\n')}
- [Tous les articles et guides](${url('/blog/')})

## Alertes arnaques

- [Alertes arnaques et fuites de données](${url('/veille/')}): alertes publiées par d’autres sites (médias, organismes officiels, sites spécialisés), rassemblées automatiquement, avec les numéros officiels utiles.
- [Les décryptages d’Octet](${url('/veille/briefs/')}): chaque dimanche, les arnaques de la semaine expliquées simplement, avec les réflexes pour les reconnaître et les sources.
${signalClair ? lien(signalClair.name, signalClair.href, `veille arnaques et cybersécurité de l’association. ${signalClair.description}`) : ''}

## Jeux de sensibilisation

Jeux gratuits, sans compte, qui se jouent dans le navigateur.

${jeux.map((jeu) => lien(jeu.name, url(jeuPath(jeu.slug)), jeu.description || jeu.seoDescription)).join('\n')}
- [Tous les jeux](${url('/sensibilisation/jeux/')})

## BD

Les BD d’Octet : une nouvelle planche chaque lundi pour comprendre le numérique sans jargon. Chaque planche est transcrite en texte.

${planches.map((planche) => `- [${uneLigne(planche.data.title)}](${url(planchePath(planche))})`).join('\n')}
- [Toutes les BD](${url('/bd/')})

## Outils

- [Le Regard d’Octet](${url('/outils/regard-octet/')}): accompagnement éditorial indépendant (phase pilote) pour rendre un contenu numérique plus clair, utile et accessible. Rapport confidentiel avec preuves, plan d’action et exemples avant/après. Ni certification RGAA, ni avis juridique, ni garantie de référencement.
- [Méthodologie du Regard d’Octet](${url('/outils/regard-octet/methodologie/')}): grille de lecture, quatre types de constats (observation, mesure, appréciation, point à vérifier), outils, place de l’IA, relecture humaine, confidentialité et limites.
- [La Boussole d’Octet](${url('/outils/boussole/')}): pré-audit SEO et GEO gratuit d’une page publique, avec explications et plan d’action.
- [RGAA Audit](https://stan69000.github.io/rgaa-audit/): pré-audit d’accessibilité RGAA 4.1.2 open source (extension Chrome et ligne de commande), développé par l’association.
${astroA11y ? lien(astroA11y.name, astroA11y.href, astroA11y.description) : ''}
- [Tous nos outils](${url('/outils/')})

## Ressources

- [Lexique du numérique](${url('/lexique/')})

## L’association

- [Présentation](${url('/asso/')})
- [Contact](${url('/contact/')})
- [Plan du site](${url('/plan-du-site/')})
`;

  return new Response(body.replace(/\n{3,}/g, '\n\n'), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
}
