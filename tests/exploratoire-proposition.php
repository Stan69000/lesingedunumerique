<?php
declare(strict_types=1);

const LSDN_CONTACT_RELAY = true;
require_once __DIR__ . '/../public/exploratoire-proposition.php';

function check(bool $ok, string $label): void
{
    if (!$ok) {
        throw new RuntimeException($label);
    }
}

$valide = [
    'resource_title' => 'Et si vous perdiez l’accès à votre compte principal ?',
    'resource_url' => 'https://exemple.org/test',
    'resource_author' => 'Auteur',
    'resource_organization' => '',
    'resource_description' => 'Un test interactif.',
    'resource_interest' => 'Utile en atelier.',
    'resource_license' => '',
    'resource_theme' => 'Autonomie numérique',
    'resource_format' => 'Test interactif',
    'resource_access' => 'Je ne sais pas',
    'resource_audience' => ['Grand public', 'Inventé', 'Grand public'],
    'resource_relation' => 'J’en suis l’auteur ou l’éditeur',
    'resource_commercial' => 'Oui',
    'discovery' => '',
    'form_referrer' => 'https://moteur.example/recherche?q=secret#x',
    'charte' => 'on',
];

$r = exploratoire_proposal_from_post($valide, 42_900);
check($r['ok'] === true, 'proposition valide');
check($r['resource']['audience'] === ['Grand public'], 'publics filtrés et dédoublonnés');
check($r['resource']['access'] === '', '« Je ne sais pas » laissé vide pour la relecture');
check(str_contains($r['message'], 'Lien : https://exemple.org/test'), 'message lisible pour le mail');
check(mb_strlen($r['message']) <= 5000, 'message borné');
check(str_contains($r['message'], 'Produit ou service payant associé : Oui'), 'activité commerciale dans le mail');
check(str_contains($r['message'], 'Temps passé sur le formulaire : 42 s (très rapide)'), 'durée courte signalée');
check(str_contains($r['message'], "Page précédente : moteur.example/recherche\n"), 'page précédente sans paramètres');
check(!isset($r['resource']['relation'], $r['resource']['commercial']), 'fiche publique inchangée');
check(exploratoire_duration_label(185_000) === '3 min 5 s', 'durée en minutes');
check(exploratoire_duration_label(3_720_000) === '1 h 2 min', 'durée en heures');
foreach (['', 'javascript:alert(1)', ['x'], 'https:///x'] as $ref) {
    check(exploratoire_referrer_label($ref) === 'inconnue ou accès direct', 'page précédente illisible');
}

// Tous les champs au maximum : rien ne doit être tronqué dans le mail.
$max = exploratoire_proposal_from_post(array_merge($valide, [
    'resource_title' => str_repeat('t', 160),
    'resource_url' => 'https://exemple.org/' . str_repeat('u', 980),
    'resource_author' => str_repeat('a', 160),
    'resource_organization' => str_repeat('o', 160),
    'resource_description' => str_repeat('d', 600),
    'resource_interest' => str_repeat('i', 1499) . 'Z',
    'resource_license' => str_repeat('l', 200),
    'resource_audience' => EXPLORATOIRE_AUDIENCES,
    'resource_relation' => EXPLORATOIRE_RELATIONS[2],
    'discovery' => str_repeat('c', 120),
    'form_referrer' => 'https://exemple.org/' . str_repeat('r', 500),
]), 3_600_000);
check($max['ok'] === true && str_ends_with($max['message'], 'Z'), 'message maximal non tronqué');

$cas = [
    'url' => ['resource_url' => 'http://exemple.org'],
    'url ' => ['resource_url' => 'javascript:alert(1)'],
    'url  ' => ['resource_url' => 'https://localhost/x'],
    'url   ' => ['resource_url' => 'https://192.168.1.10/x'],
    'url    ' => ['resource_url' => 'https://user:pass@exemple.org/'],
    'missing' => ['resource_title' => '  '],
    'missing ' => ['resource_author' => '', 'resource_organization' => ''],
    'missing  ' => ['resource_audience' => ['Inventé']],
    'missing   ' => ['charte' => ''],
    'missing    ' => ['resource_relation' => ''],
    'missing     ' => ['resource_commercial' => ''],
    'invalid    ' => ['resource_commercial' => 'Peut-être'],
    'invalid     ' => ['discovery' => str_repeat('x', 121)],
    'invalid' => ['resource_theme' => 'Thème inventé'],
    'invalid ' => ['resource_description' => str_repeat('x', 601)],
    'invalid  ' => ['resource_audience' => 'Grand public'],
    'invalid   ' => ['resource_author' => ['tableau']],
];
foreach ($cas as $attendu => $modif) {
    $res = exploratoire_proposal_from_post(array_merge($valide, $modif), 90_000);
    check($res['ok'] === false && $res['status'] === trim($attendu), 'refus attendu : ' . trim($attendu) . ' ' . json_encode($modif));
}

echo "exploratoire-proposition: ok\n";
