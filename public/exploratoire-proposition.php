<?php
declare(strict_types=1);

if (!defined('LSDN_CONTACT_RELAY')) {
    http_response_code(404);
    exit;
}

/**
 * Proposition de ressource pour l'Exploratoire d'Octet, reçue par contact.php
 * (formulaire /ressources/proposer/). Mêmes protections que le contact :
 * Turnstile, CSRF, pot de miel, délai minimal et limite de débit. La fiche
 * structurée part dans le relais signé vers l'admin (champ `resource`), qui
 * la range « Nouvelle proposition » : rien n'est jamais publié d'ici.
 * Bornes alignées sur ProposalSchema (admin, core/lsdn/exploratoire.ts).
 */

const EXPLORATOIRE_SUBJECT = 'Exploratoire - Proposition';

const EXPLORATOIRE_THEMES = [
    'Autonomie numérique', 'Cybersécurité et arnaques', 'Données personnelles et vie privée', 'Intelligence artificielle',
    'Démarches en ligne', 'Éducation aux médias et à l’information', 'Parentalité et numérique', 'Accessibilité et inclusion',
    'Associations et numérique', 'Matériel et logiciels', 'Autre',
];
const EXPLORATOIRE_FORMATS = ['Test interactif', 'Jeu', 'Guide', 'Fiche pratique', 'Vidéo', 'Podcast', 'Bande dessinée', 'Cours ou parcours', 'Outil', 'Article', 'Autre'];
const EXPLORATOIRE_AUDIENCES = ['Grand public', 'Seniors', 'Jeunes', 'Parents', 'Enseignants et formateurs', 'Aidants et médiateurs numériques', 'Associations'];
const EXPLORATOIRE_ACCESS = ['Gratuit', 'Gratuit avec inscription', 'Gratuit avec contenus payants', 'Payant', 'Je ne sais pas'];
/** Listes identiques à celles de proposer.astro (vérifié par tests/exploratoire.test.mjs). */
const EXPLORATOIRE_RELATIONS = ['Je l’ai découverte ou utilisée', 'J’en suis l’auteur ou l’éditeur', 'Je travaille pour son éditeur ou je suis rémunéré pour la proposer'];
const EXPLORATOIRE_COMMERCIAL = ['Non', 'Oui', 'Je ne sais pas'];
/** En dessous, un formulaire aussi long a sans doute été collé ou rempli par un programme : simple repère, jamais un refus. */
const EXPLORATOIRE_FAST_SECONDS = 60;

/** Texte nettoyé, ou null s'il n'est pas une chaîne ou dépasse la borne. */
function exploratoire_text(array $post, string $key, int $max): ?string
{
    $value = $post[$key] ?? '';
    if (!is_string($value)) {
        return null;
    }
    $value = trim(str_replace("\0", '', $value));
    return mb_strlen($value) <= $max ? $value : null;
}

/** Lien public en HTTPS, sans identifiants ni adresse locale. */
function exploratoire_valid_url(string $url): bool
{
    if (mb_strlen($url) > 1000 || !filter_var($url, FILTER_VALIDATE_URL)) {
        return false;
    }
    $parts = parse_url($url);
    if (!is_array($parts) || strtolower((string) ($parts['scheme'] ?? '')) !== 'https') {
        return false;
    }
    if (isset($parts['user']) || isset($parts['pass'])) {
        return false;
    }
    $host = strtolower((string) ($parts['host'] ?? ''));
    if ($host === '' || $host === 'localhost' || !str_contains($host, '.') || str_ends_with($host, '.local')) {
        return false;
    }
    if (filter_var($host, FILTER_VALIDATE_IP) && !filter_var($host, FILTER_VALIDATE_IP, FILTER_FLAG_NO_PRIV_RANGE | FILTER_FLAG_NO_RES_RANGE)) {
        return false;
    }
    return true;
}

/** Durée lisible entre l'ouverture de la page et l'envoi, déclarée par le navigateur. */
function exploratoire_duration_label(int $elapsedMs): string
{
    $seconds = intdiv(max(0, $elapsedMs), 1000);
    if ($seconds < EXPLORATOIRE_FAST_SECONDS) {
        return $seconds . ' s (très rapide)';
    }
    $minutes = intdiv($seconds, 60);
    return $minutes < 60 ? $minutes . ' min ' . ($seconds % 60) . ' s' : intdiv($minutes, 60) . ' h ' . ($minutes % 60) . ' min';
}

/** Page précédente réduite au domaine et au chemin : ni paramètres ni ancre. */
function exploratoire_referrer_label(mixed $referrer): string
{
    $parts = is_string($referrer) ? parse_url(trim($referrer)) : false;
    if (!is_array($parts) || !in_array($parts['scheme'] ?? '', ['http', 'https'], true) || ($parts['host'] ?? '') === '') {
        return 'inconnue ou accès direct';
    }
    $label = preg_replace('/[\x00-\x1F\x7F]/', '', $parts['host'] . ($parts['path'] ?? ''));
    return mb_substr((string) $label, 0, 120);
}

/**
 * @return array{ok: true, resource: array<string, mixed>, message: string}|array{ok: false, status: string}
 */
function exploratoire_proposal_from_post(array $post, int $elapsedMs): array
{
    $title = exploratoire_text($post, 'resource_title', 160);
    $url = exploratoire_text($post, 'resource_url', 1000);
    $author = exploratoire_text($post, 'resource_author', 160);
    $organization = exploratoire_text($post, 'resource_organization', 160);
    $description = exploratoire_text($post, 'resource_description', 600);
    $interest = exploratoire_text($post, 'resource_interest', 1500);
    $license = exploratoire_text($post, 'resource_license', 200);
    $theme = exploratoire_text($post, 'resource_theme', 80);
    $format = exploratoire_text($post, 'resource_format', 60);
    $access = exploratoire_text($post, 'resource_access', 60);
    $relation = exploratoire_text($post, 'resource_relation', 80);
    $commercial = exploratoire_text($post, 'resource_commercial', 20);
    $discovery = exploratoire_text($post, 'discovery', 120);

    $fields = [$title, $url, $author, $organization, $description, $interest, $license, $theme, $format, $access, $relation, $commercial, $discovery];
    if (in_array(null, $fields, true)) {
        return ['ok' => false, 'status' => 'invalid'];
    }
    if (in_array('', [$title, $url, $description, $interest, $theme, $format, $access, $relation, $commercial], true) || ($author === '' && $organization === '')) {
        return ['ok' => false, 'status' => 'missing'];
    }
    if (($post['charte'] ?? '') !== 'on') {
        return ['ok' => false, 'status' => 'missing'];
    }
    if (!exploratoire_valid_url($url)) {
        return ['ok' => false, 'status' => 'url'];
    }
    if (!in_array($theme, EXPLORATOIRE_THEMES, true) || !in_array($format, EXPLORATOIRE_FORMATS, true) || !in_array($access, EXPLORATOIRE_ACCESS, true)) {
        return ['ok' => false, 'status' => 'invalid'];
    }
    if (!in_array($relation, EXPLORATOIRE_RELATIONS, true) || !in_array($commercial, EXPLORATOIRE_COMMERCIAL, true)) {
        return ['ok' => false, 'status' => 'invalid'];
    }

    $audience = $post['resource_audience'] ?? [];
    if (!is_array($audience)) {
        return ['ok' => false, 'status' => 'invalid'];
    }
    $audience = array_values(array_unique(array_filter($audience, static fn ($a) => is_string($a) && in_array($a, EXPLORATOIRE_AUDIENCES, true))));
    if ($audience === []) {
        return ['ok' => false, 'status' => 'missing'];
    }

    $resource = [
        'title' => $title,
        'url' => $url,
        'author' => $author,
        'organization' => $organization,
        'description' => $description,
        'interest' => $interest,
        'audience' => $audience,
        'theme' => $theme,
        'format' => $format,
        'access' => $access === 'Je ne sais pas' ? '' : $access,
        'license' => $license,
    ];

    $lines = [
        'Proposition pour l’Exploratoire d’Octet',
        '',
        'Titre : ' . $title,
        'Lien : ' . $url,
        'Auteur : ' . ($author !== '' ? $author : '—'),
        'Organisme : ' . ($organization !== '' ? $organization : '—'),
        'Thématique : ' . $theme,
        'Format : ' . $format,
        'Public : ' . implode(', ', $audience),
        'Accès : ' . $access,
        'Licence : ' . ($license !== '' ? $license : 'non précisée'),
        '',
        'Repères pour le tri',
        'Lien avec la ressource : ' . $relation,
        'Produit ou service payant associé : ' . $commercial,
        'Nous a connus par : ' . ($discovery !== '' ? $discovery : 'non précisé'),
        'Temps passé sur le formulaire : ' . exploratoire_duration_label($elapsedMs),
        'Page précédente : ' . exploratoire_referrer_label($post['form_referrer'] ?? ''),
        '',
        'Description :',
        $description,
        '',
        'Intérêt pédagogique :',
        $interest,
    ];

    return ['ok' => true, 'resource' => $resource, 'message' => mb_substr(implode("\n", $lines), 0, 5000)];
}
