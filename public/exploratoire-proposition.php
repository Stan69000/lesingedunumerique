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
const EXPLORATOIRE_FORMATS = ['Test interactif', 'Jeu', 'Guide', 'Fiche pratique', 'Vidéo', 'Podcast', 'Cours ou parcours', 'Outil', 'Article', 'Autre'];
const EXPLORATOIRE_AUDIENCES = ['Grand public', 'Seniors', 'Jeunes', 'Parents', 'Enseignants et formateurs', 'Aidants et médiateurs numériques', 'Associations'];
const EXPLORATOIRE_ACCESS = ['Gratuit', 'Gratuit avec inscription', 'Gratuit avec contenus payants', 'Payant', 'Je ne sais pas'];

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

/**
 * @return array{ok: true, resource: array<string, mixed>, message: string}|array{ok: false, status: string}
 */
function exploratoire_proposal_from_post(array $post): array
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

    $fields = [$title, $url, $author, $organization, $description, $interest, $license, $theme, $format, $access];
    if (in_array(null, $fields, true)) {
        return ['ok' => false, 'status' => 'invalid'];
    }
    if (in_array('', [$title, $url, $description, $interest, $theme, $format, $access], true) || ($author === '' && $organization === '')) {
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
        'Description :',
        $description,
        '',
        'Intérêt pédagogique :',
        $interest,
    ];

    return ['ok' => true, 'resource' => $resource, 'message' => mb_substr(implode("\n", $lines), 0, 5000)];
}
