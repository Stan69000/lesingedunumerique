<?php
declare(strict_types=1);

/**
 * Relais de lecture du calendrier des cyberattaques du Signal Clair, pour la
 * recherche de /mes-donnees-ont-fuite/. Passer par ici évite d'ouvrir l'API du
 * Signal Clair aux autres sites. Le nom cherché n'arrive jamais jusqu'ici : le
 * navigateur reçoit toute la liste et cherche dedans.
 */
const FUITES_API = 'https://lesignalclair.fr/api/v1/incidents/calendrier';
// Une fiche corrigée ou retirée dans l'admin du Signal Clair doit vite l'être ici aussi.
const FUITES_FRAICHEUR = 300;
// Signal Clair en panne : la dernière liste sert encore six heures, puis la recherche se cache.
const FUITES_SECOURS = 21600;
const FUITES_PAUSE = 60;
const FUITES_MOIS_MAX = 36;
const FUITES_TAILLE_MAX = 3000000;

const FUITES_STATUTS = ['CONFIRMED' => 'confirme', 'INVESTIGATING' => 'en-cours', 'CLAIMED' => 'revendique'];
// Libellés du Signal Clair → situations de src/data/fuites-situations.json.
const FUITES_DONNEES = [
    'Coordonnées' => 'contact',
    'Mot de passe' => 'mot-de-passe',
    'IBAN' => 'iban',
    'Carte bancaire' => 'carte',
    'Pièce d’identité' => 'identite',
    'Numéro de sécurité sociale' => 'sante',
    'Données de santé' => 'sante',
];

function fuites_texte(mixed $valeur, int $max): string
{
    if (!is_string($valeur)) {
        return '';
    }
    $propre = preg_replace('/[\s\p{Cc}\p{Cf}]+/u', ' ', $valeur);
    return is_string($propre) ? mb_substr(trim($propre), 0, $max) : '';
}

/** Mois « AAAA-MM » de $premier à $dernier inclus, les plus récents d'abord. */
function fuites_mois(string $premier, string $dernier): array
{
    $format = '/^\d{4}-(0[1-9]|1[0-2])$/';
    if (!preg_match($format, $premier) || !preg_match($format, $dernier)) {
        return [];
    }
    $mois = [];
    for ($m = $dernier; $m >= $premier && count($mois) < FUITES_MOIS_MAX;) {
        $mois[] = $m;
        [$a, $n] = array_map('intval', explode('-', $m));
        $m = $n === 1 ? sprintf('%04d-12', $a - 1) : sprintf('%04d-%02d', $a, $n - 1);
    }
    return $mois;
}

/**
 * Ne garde que les champs affichés. Null si la réponse n'a pas la forme
 * attendue : mieux vaut pas de liste qu'une liste vide prise pour « rien trouvé ».
 */
function fuites_incidents(mixed $reponse, string $mois): ?array
{
    $donnees = is_array($reponse) ? ($reponse['data'] ?? null) : null;
    if (!is_array($donnees) || ($donnees['month'] ?? null) !== $mois || !is_array($donnees['days'] ?? null)) {
        return null;
    }
    $liste = [];
    foreach ($donnees['days'] as $jour) {
        $date = is_array($jour) ? ($jour['day'] ?? null) : null;
        if (!is_string($date) || !preg_match('/^' . $mois . '-\d{2}$/', $date) || !is_array($jour['incidents'] ?? null)) {
            return null;
        }
        foreach ($jour['incidents'] as $i) {
            $nom = is_array($i) ? fuites_texte($i['organization'] ?? null, 120) : '';
            $statut = is_array($i) && is_string($i['status'] ?? null) ? (FUITES_STATUTS[$i['status']] ?? null) : null;
            // Un statut inconnu ne doit jamais passer pour une confirmation.
            if ($nom === '' || $statut === null) {
                continue;
            }
            $genres = array_filter(is_array($i['dataKinds'] ?? null) ? $i['dataKinds'] : [], 'is_string');
            $types = array_values(array_unique(array_filter(array_map(static fn ($g) => FUITES_DONNEES[$g] ?? null, $genres))));
            $liste[] = [
                'nom' => $nom,
                'jour' => $date,
                'statut' => $statut,
                'presse' => ($i['reported'] ?? null) === true,
                'donnees' => $types,
                'identite' => in_array('Identité', $genres, true),
                // « Autre » compte dans les chiffres du mois, même sans geste associé.
                'connu' => $genres !== [],
                'quoi' => fuites_texte($i['what'] ?? null, 300),
                'via' => fuites_texte($i['via'] ?? null, 120),
                'sources' => is_array($i['sources'] ?? null) ? count($i['sources']) : 0,
            ];
        }
    }
    return $liste;
}

/** Lit plusieurs adresses en parallèle. Null dès qu'une seule manque. */
function fuites_lire(array $adresses): ?array
{
    if (!function_exists('curl_multi_init')) {
        return null;
    }
    $multi = curl_multi_init();
    $corps = [];
    $poignees = [];
    foreach ($adresses as $cle => $adresse) {
        $ch = curl_init($adresse);
        $corps[$cle] = '';
        curl_setopt_array($ch, [
            CURLOPT_FOLLOWLOCATION => false,
            CURLOPT_PROTOCOLS => CURLPROTO_HTTPS,
            CURLOPT_CONNECTTIMEOUT => 3,
            CURLOPT_TIMEOUT => 8,
            CURLOPT_ENCODING => '',
            CURLOPT_HTTPHEADER => ['Accept: application/json'],
            CURLOPT_WRITEFUNCTION => static function ($ch, string $morceau) use (&$corps, $cle): int {
                if (strlen($corps[$cle]) + strlen($morceau) > FUITES_TAILLE_MAX) {
                    return 0;
                }
                $corps[$cle] .= $morceau;
                return strlen($morceau);
            },
        ]);
        $poignees[$cle] = $ch;
        curl_multi_add_handle($multi, $ch);
    }
    do {
        $etat = curl_multi_exec($multi, $actifs);
        if ($actifs) {
            curl_multi_select($multi, 1.0);
        }
    } while ($actifs && $etat === CURLM_OK);

    $reponses = [];
    foreach ($poignees as $cle => $ch) {
        $json = (int) curl_getinfo($ch, CURLINFO_RESPONSE_CODE) === 200 ? json_decode($corps[$cle], true) : null;
        curl_multi_remove_handle($multi, $ch);
        if (!is_array($json)) {
            return null;
        }
        $reponses[$cle] = $json;
    }
    return $reponses;
}

/** @param callable(array): ?array $lire */
function fuites_construire(callable $lire, int $maintenant): ?array
{
    $courant = $lire(['courant' => FUITES_API])['courant'] ?? null;
    $dernier = $courant['data']['currentMonth'] ?? null;
    $premier = $courant['data']['firstMonth'] ?? null;
    $mois = is_string($dernier) && is_string($premier) ? fuites_mois($premier, $dernier) : [];
    if ($mois === []) {
        return null;
    }
    $adresses = [];
    foreach (array_slice($mois, 1) as $m) {
        $adresses[$m] = FUITES_API . '?month=' . $m;
    }
    $autres = $adresses === [] ? [] : $lire($adresses);
    if ($autres === null) {
        return null;
    }
    $incidents = [];
    foreach ([$mois[0] => $courant] + $autres as $m => $reponse) {
        $liste = fuites_incidents($reponse, (string) $m);
        if ($liste === null) {
            return null;
        }
        array_push($incidents, ...$liste);
    }
    if ($incidents === []) {
        return null;
    }
    usort($incidents, static fn ($a, $b) => strcmp($b['jour'], $a['jour']));
    return ['depuis' => end($incidents)['jour'], 'maj' => $maintenant, 'incidents' => $incidents];
}

/** Liste gardée sur le disque, si elle a moins de $age secondes. */
function fuites_cache(string $fichier, int $age, int $maintenant): ?string
{
    clearstatcache(true, $fichier);
    if (!is_file($fichier) || $maintenant - (int) filemtime($fichier) >= $age) {
        return null;
    }
    $json = file_get_contents($fichier);
    return is_string($json) && $json !== '' ? $json : null;
}

/** @param callable(array): ?array $lire */
function fuites_json(string $dossier, callable $lire, int $maintenant): ?string
{
    $fichier = $dossier . '/lsdn-fuites-v1.json';
    $panne = $dossier . '/lsdn-fuites-v1.panne';
    $frais = fuites_cache($fichier, FUITES_FRAICHEUR, $maintenant);
    if ($frais !== null) {
        return $frais;
    }
    // Après un échec, une minute de pause : une panne là-bas ne doit pas occuper tous les processus d'ici.
    clearstatcache(true, $panne);
    if (is_file($panne) && $maintenant - (int) filemtime($panne) < FUITES_PAUSE) {
        return fuites_cache($fichier, FUITES_SECOURS, $maintenant);
    }
    $verrou = @fopen($dossier . '/lsdn-fuites-v1.lock', 'c');
    if ($verrou !== false && !flock($verrou, LOCK_EX | LOCK_NB)) {
        $ancien = fuites_cache($fichier, FUITES_SECOURS, $maintenant);
        if ($ancien !== null) {
            return $ancien;
        }
        flock($verrou, LOCK_EX);
        $frais = fuites_cache($fichier, FUITES_FRAICHEUR, $maintenant);
        if ($frais !== null) {
            return $frais;
        }
    }
    $liste = fuites_construire($lire, $maintenant);
    $json = $liste === null ? false : json_encode($liste, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    if (!is_string($json)) {
        @touch($panne, $maintenant);
        error_log('[fuites] calendrier du Signal Clair illisible');
        return fuites_cache($fichier, FUITES_SECOURS, $maintenant);
    }
    // Écrit à côté puis renommé : personne ne lit un fichier à moitié écrit.
    $temporaire = @tempnam($dossier, 'lsdn-fuites-');
    if (is_string($temporaire) && @file_put_contents($temporaire, $json) !== false) {
        @touch($temporaire, $maintenant);
        @rename($temporaire, $fichier);
    }
    return $json;
}

if (defined('LSDN_FUITES_TEST')) {
    return;
}

header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('X-Robots-Tag: noindex');
if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'GET') {
    header('Allow: GET');
    http_response_code(405);
    exit;
}
$json = fuites_json(sys_get_temp_dir(), 'fuites_lire', time());
if ($json === null) {
    header('Cache-Control: no-store');
    http_response_code(503);
    echo '{"erreur":"indisponible"}';
    exit;
}
header('Cache-Control: public, max-age=300');
echo $json;
