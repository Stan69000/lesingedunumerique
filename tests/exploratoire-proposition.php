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
    'charte' => 'on',
];

$r = exploratoire_proposal_from_post($valide);
check($r['ok'] === true, 'proposition valide');
check($r['resource']['audience'] === ['Grand public'], 'publics filtrés et dédoublonnés');
check($r['resource']['access'] === '', '« Je ne sais pas » laissé vide pour la relecture');
check(str_contains($r['message'], 'Lien : https://exemple.org/test'), 'message lisible pour le mail');
check(mb_strlen($r['message']) <= 5000, 'message borné');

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
    'invalid' => ['resource_theme' => 'Thème inventé'],
    'invalid ' => ['resource_description' => str_repeat('x', 601)],
    'invalid  ' => ['resource_audience' => 'Grand public'],
    'invalid   ' => ['resource_author' => ['tableau']],
];
foreach ($cas as $attendu => $modif) {
    $res = exploratoire_proposal_from_post(array_merge($valide, $modif));
    check($res['ok'] === false && $res['status'] === trim($attendu), 'refus attendu : ' . trim($attendu) . ' ' . json_encode($modif));
}

echo "exploratoire-proposition: ok\n";
