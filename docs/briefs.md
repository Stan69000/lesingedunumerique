# Ajouter un décryptage d’Octet

La source de vérité est `src/content/briefs/*.md`. Aucun changement d’interface ni service supplémentaire n’est nécessaire. Le modèle reste hors de la collection pour ne jamais devenir un article public.

## Depuis un brief texte

1. Créer une branche dédiée depuis `main` à jour.
2. Copier `templates/brief-weekly.md` hors de la collection (par exemple `/tmp/mon-brief.md`). Remplacer tous les exemples, dates, titres et liens ; coller le texte dans le corps Markdown. Vérifier les faits et les sources. Ne pas transformer une ancienne alerte en actualité récente sans preuve.
3. Garder `draft: true` pendant la préparation. Mettre explicitement `draft: false` après relecture pour publier ; garder `demo: false` pour un vrai brief.
4. Installer les dépendances avec `npm ci`, puis importer depuis la racine :

   ```sh
   npm run brief:add -- /tmp/mon-brief.md 2026-10-19-arnaques.md
   ```

5. Examiner le diff et le résultat avec `npm run preview`, puis committer le Markdown et ouvrir une PR. La CI existante exécute aussi le build. La fusion après validation déclenche le déploiement existant ; l’import ne committe, ne pousse et ne fusionne rien.

L’import exige une branche dédiée, un nom daté sans chemin, un corps non vide et refuse tout écrasement. Il lance `npm run build` : Astro valide le schéma existant (dates, période ordonnée, au moins une arnaque et une source HTTPS). En cas d’échec, seul le nouveau fichier est retiré ; le fichier source est conservé. Les sorties du build peuvent rester dans `dist/` : relancer un build après correction avant prévisualisation.

Pour corriger un brief déjà versionné, éditer directement son Markdown sur une branche et lancer `npm run build`. L’import n’est pas un éditeur et ne modifie pas les anciens briefs.

## Contrat Markdown

Le frontmatter YAML doit contenir `title`, `description`, `pubDate`, `periodStart`, `periodEnd`, `scams` (objets `id` / `name`) et `sources` (objets `title` / `url` HTTPS). Utiliser des dates ISO `AAAA-MM-JJ`, des identifiants d’arnaques uniques en minuscules et tirets, et du Markdown sans HTML ni script. `type` accepte `weekly`, `monthly` ou `evergreen`. La référence complète reste `src/content.config.ts` et le brief existant dans `src/content/briefs/`.

`getPublishedBriefs()` sélectionne les fichiers non brouillons dont `pubDate` est passée au moment du build, triés par date décroissante (puis identifiant en cas d’égalité). Le premier alimente `/veille/` ; les autres restent dans `/veille/briefs/`. Un brief futur n’apparaît qu’après un nouveau build et déploiement à partir de sa date. Préférer une date de publication différente pour chaque édition.

Le libellé existant dépend du type : `weekly` affiche « Hebdomadaire », `evergreen` affiche « Conseils pratiques ». Le design reste identique.

## Mise en page

La page d’un décryptage (`src/lib/brief-layout.mjs`) reconnaît les conventions du modèle et les met en forme ; ce qui n’est pas reconnu s’affiche tel quel, sans être perdu :

- `## 1. Nom de l’arnaque` ouvre une carte numérotée. Il en faut une par entrée de `scams`, dans le même ordre : le sommaire et les ancres (`#identifiant`) en dépendent, et `npm run test:briefs` le vérifie en CI.
- `**Statut : … ; ….**` devient des étiquettes, une par segment séparé par « ; ».
- `**Le piège.**`, `**Pourquoi ça marche.**`, `**Ce qui doit alerter.**` et `**Le réflexe d’Octet.**` deviennent quatre blocs ; les autres paragraphes de la section (liens vers une fiche, précisions) s’affichent sous ces blocs.
- `**Exemple de message (fictif).** …` dans une section d’arnaque s’affiche en bulle de message, marquée comme reconstituée. Facultatif ; jamais de vrai lien ni de vrai numéro (`[lien]`, `0X XX XX XX XX`).
- `## La phrase à retenir` suivi d’une citation `>` devient le bandeau ; `## Les réflexes d’Octet` affiche sa liste numérotée en étapes ; `## Vous avez déjà … ?` devient l’encadré d’urgence.
- La ligne d’ouverture `**Édition du … — France.** Période de veille …` n’est pas répétée : les dates figurent déjà en tête de page.

Trois ajouts sont calculés sans rien écrire dans le brief. Une arnaque dont l’identifiant figure dans une autre édition publiée renvoie vers elle (« Déjà traitée le … » / « Revue le … ») : réutiliser le même `id` pour une même arnaque d’une semaine à l’autre. Une planche BD d’Octet est proposée d’après les mots de l’identifiant, selon les règles de `src/data/brief-bd.json`, sans répéter la même planche dans une édition. Le guide du Signal Clair qui traite la même arnaque est proposé d’après `src/data/brief-guides.json` : tous les mots d’un motif doivent figurer dans l’identifiant, sinon aucun guide n’est affiché. À compléter quand un guide sort sur Le Signal Clair.

La page `/veille/briefs/` range ces mêmes arnaques par piège (`src/lib/pieges.mjs`). Une arnaque nouvelle y apparaît seule. `src/data/pieges.json` sert à affiner : thèmes, mots de recherche en plus, regroupement de deux identifiants qui parlent du même piège. Les grands décryptages du mois sont listés dans `src/data/grands-decryptages.json`.

## Préparation depuis l’admin (relecture humaine)

Depuis novembre 2026, l’admin (Admin-Sites-Astro, menu Le Singe du Numérique → Décryptages) prépare chaque dimanche à 7 h un **brouillon** : Claude cherche et lit les pages des sites officiels sur la semaine écoulée, en s’aidant des actualités « Cyber Arnaque » collectées par Le Signal Clair, puis rend le décryptage au format ci-dessus. Les arnaques des huit dernières éditions sont signalées comme doublons. Rien n’est publié sans relecture : le bouton « Publier sur le site » écrit `src/content/briefs/AAAA-MM-JJ-arnaques.md`, committe sur `main` et lance le déploiement.

Cette préparation remplace l’automatisation Codex décrite ci-dessous, à désactiver dans Codex une fois l’admin déployé. Si les deux tournent la même semaine, l’admin refuse de publier une édition déjà présente sur `main`.

## Le grand décryptage du mois

Un seul sujet expliqué à fond, avec une lecture Tout public, une lecture Junior et un jeu. Deux origines, réunies par `src/lib/grands.ts` pour la page des décryptages, le plan du site, la recherche et `llms.txt` :

- une page faite à la main, comme `ce-que-cachent-les-images.astro`, déclarée dans `src/data/grands-decryptages.json`. Son champ `reseaux` contient les textes des cartes Instagram et Facebook, lus par l'admin : les garder identiques à la page ;
- un fichier `src/content/mensuels/<adresse>.json` écrit par l'admin après relecture, affiché par `src/pages/veille/briefs/[mensuel].astro`.

Le schéma `mensuels` de `src/content.config.ts` refuse un texte vide ou une source sans https : la construction échoue et rien n'est mis en ligne. Les mots du lexique sont reliés tout seuls à leur première apparition (`src/lib/grands-texte.mjs`). Les textes viennent du fichier et sont affichés comme du texte, jamais comme du HTML.

## Ancienne publication automatique (Codex)

L’automatisation Codex « Brief hebdomadaire d’Octet — publication automatique » prépare l’édition chaque dimanche à 8 h (Europe/Paris). Elle couvre le dimanche précédent au samedi inclus, consulte des sources primaires et crée `src/content/briefs/AAAA-MM-JJ-arnaques.md` sur une branche dédiée. Elle reprend une PR existante pour éviter les doublons.

Depuis l’autorisation explicite du 26 octobre 2026, l’agent relit les faits et leurs sources, valide le build et l’affichage du dernier brief, puis attend la réussite de tous les contrôles GitHub requis sur le dernier commit. Il marque la PR prête et la fusionne en squash, sans intervention manuelle si ces conditions sont réunies. Il ne fusionne que la PR du brief de cette édition, jamais une modification extérieure à ce périmètre. Les protections de branche restent appliquées.

La fusion déclenche `Deploy O2Switch`. L’agent vérifie le déploiement, son contrôle de santé et la présence du brief sur `/veille/` et sur sa page avant d’annoncer sa publication. Une source insuffisante, un contrôle absent ou échoué, une modification humaine inattendue ou une panne de déploiement bloque la publication automatique et déclenche un signalement.

La planification reste gérée dans Codex, hors du dépôt. Elle dépend de l’application disponible et de ses accès aux sources et à GitHub ; ce dépôt n’exécute pas un générateur autonome côté serveur. Les notifications sont limitées à une publication effective ou à un problème nécessitant une action. L’import local reste utilisable manuellement et ne pousse ni ne fusionne à lui seul.
