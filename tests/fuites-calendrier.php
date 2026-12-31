<?php
declare(strict_types=1);

const LSDN_FUITES_TEST = true;
require_once __DIR__ . '/../public/fuites-calendrier.php';

function check(bool $ok, string $label): void
{
    if (!$ok) {
        throw new RuntimeException($label);
    }
}

function incident(array $champs = []): array
{
    return $champs + [
        'organization' => 'Mairie d’Essai', 'status' => 'CONFIRMED', 'reported' => true, 'what' => 'Des fichiers ont été copiés.',
        'dataKinds' => ['Coordonnées', 'IBAN'], 'via' => null, 'claimedBy' => 'groupe-pirate',
        'sources' => [['name' => 'Journal', 'url' => 'https://exemple.fr/a']],
    ];
}

function mois(string $mois, array $incidents, string $premier = '2026-11', string $dernier = '2026-12'): array
{
    return ['data' => ['month' => $mois, 'currentMonth' => $dernier, 'firstMonth' => $premier, 'days' => [['day' => $mois . '-27', 'incidents' => $incidents]]]];
}

check(fuites_mois('2026-11', '2027-01') === ['2027-01', '2026-12', '2026-11'], 'mois, passage d’année');
check(fuites_mois('2026-13', '2027-01') === [], 'mois impossible');
check(count(fuites_mois('1990-01', '2027-01')) === FUITES_MOIS_MAX, 'nombre de mois borné');

$fiche = fuites_incidents(mois('2026-12', [incident()]), '2026-12')[0];
check($fiche['statut'] === 'confirme' && $fiche['presse'] === true && $fiche['donnees'] === ['contact', 'iban'] && $fiche['sources'] === 1 && $fiche['connu'] === true, 'fiche réduite');
check(!str_contains((string) json_encode($fiche), 'groupe-pirate'), 'le nom des pirates n’est pas repris');

$tous = fuites_incidents(mois('2026-12', [incident(['dataKinds' => ['Identité', 'Autre', 'Mot de passe', 'Carte bancaire', 'Pièce d’identité', 'Numéro de sécurité sociale', 'Données de santé', 'Inconnu', 3]])]), '2026-12')[0];
check($tous['donnees'] === ['mot-de-passe', 'carte', 'identite', 'sante'] && $tous['identite'] === true, 'types de données');

$autre = fuites_incidents(mois('2026-12', [incident(['dataKinds' => ['Autre']]), incident(['dataKinds' => []])]), '2026-12');
check($autre[0]['connu'] === true && $autre[0]['donnees'] === [] && $autre[1]['connu'] === false, '« Autre » : contenu connu, sans geste');

$liste = fuites_incidents(mois('2026-12', [incident(['status' => 'NOUVEAU']), incident(['organization' => " \u{200B} "]), incident(['status' => 'CLAIMED']), 'x']), '2026-12');
check(count($liste) === 1 && $liste[0]['statut'] === 'revendique', 'statut inconnu et nom vide écartés');
check(mb_strlen(fuites_texte(str_repeat('é', 500), 120)) === 120, 'texte borné');

foreach ([null, [], ['data' => ['month' => '2026-12']], mois('2026-11', [incident()]), ['data' => ['month' => '2026-12', 'days' => [['day' => 'x', 'incidents' => []]]]]] as $abime) {
    check(fuites_incidents($abime, '2026-12') === null, 'réponse abîmée refusée');
}

$dossier = sys_get_temp_dir() . '/lsdn-fuites-test-' . bin2hex(random_bytes(6));
mkdir($dossier, 0700);
$appels = 0;
$enPanne = false;
$nom = 'Mairie d’Essai';
$lire = static function (array $adresses) use (&$appels, &$enPanne, &$nom): ?array {
    $appels++;
    if ($enPanne) {
        return null;
    }
    $reponses = [];
    foreach ($adresses as $cle => $adresse) {
        check(str_starts_with($adresse, 'https://lesignalclair.fr/api/v1/incidents/calendrier'), 'adresse fixe');
        $reponses[$cle] = $cle === 'courant' ? mois('2026-12', [incident(['organization' => $nom])]) : mois($cle, [incident(['organization' => 'Ancien'])]);
    }
    return $reponses;
};

try {
    ini_set('error_log', $dossier . '/journal');
    $t = 1_800_000_000;
    $un = json_decode((string) fuites_json($dossier, $lire, $t), true);
    check(array_column($un['incidents'], 'nom') === ['Mairie d’Essai', 'Ancien'], 'tous les mois, récents d’abord');
    check($un['depuis'] === '2026-11-27' && $un['maj'] === $t, 'période annoncée');
    check($appels === 2, 'deux lectures');

    $nom = 'Nom corrigé';
    fuites_json($dossier, $lire, $t + FUITES_FRAICHEUR - 1);
    check($appels === 2, 'liste fraîche relue sur le disque');
    check(str_contains((string) fuites_json($dossier, $lire, $t + FUITES_FRAICHEUR), 'Nom corrigé'), 'une correction arrive après cinq minutes');

    $enPanne = true;
    $t2 = $t + FUITES_FRAICHEUR;
    $avant = $appels;
    $secours = json_decode((string) fuites_json($dossier, $lire, $t2 + 400), true);
    check($secours['maj'] === $t2, 'panne : ancienne liste, avec sa vraie date');
    fuites_json($dossier, $lire, $t2 + 430);
    check($appels === $avant + 1, 'une minute de pause après un échec');
    check(fuites_json($dossier, $lire, $t2 + FUITES_SECOURS) === null, 'liste trop vieille : plus de recherche');

    $enPanne = false;
    check(fuites_json($dossier, $lire, $t2 + FUITES_SECOURS + FUITES_PAUSE) !== null, 'retour du service');
} finally {
    array_map('unlink', glob($dossier . '/*') ?: []);
    rmdir($dossier);
}

check(fuites_construire(static fn (array $a) => array_map(static fn () => mois('2026-12', [], '2026-12'), $a), 1) === null, 'liste vide : traitée comme une panne');
echo "fuites-calendrier: ok\n";
