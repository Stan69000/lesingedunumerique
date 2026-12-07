<?php
declare(strict_types=1);
// Relais strict vers un seul service HTTPS. Aucun rapport ni secret sur disque.
header('Content-Type: text/html; charset=utf-8');
header('Cache-Control: private, no-store, max-age=0');
header('X-Robots-Tag: noindex, nofollow, noarchive');
// same-origin et non no-referrer : avec no-referrer, le navigateur envoie « Origin: null » au POST du code, refusé plus bas.
header('Referrer-Policy: same-origin');
header('X-Content-Type-Options: nosniff');
function unavailable(int $status): never {
    http_response_code($status);
    echo '<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Accès indisponible</title><main><h1>Accès indisponible</h1><p>Vérifiez votre lien ou contactez Le Singe du Numérique.</p></main></html>';
    exit;
}
$id = $_GET['id'] ?? '';
if (!is_string($id) || !preg_match('/\A[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}\z/D', $id)) unavailable(404);
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
if (!in_array($method, ['GET','POST'], true)) unavailable(405);
if (!function_exists('curl_init')) unavailable(503);
if ($method === 'POST' && isset($_SERVER['HTTP_ORIGIN']) && $_SERVER['HTTP_ORIGIN'] !== 'https://lesingedunumerique.fr') unavailable(403);
$ch = curl_init('https://admin.stan-bouchet.fr/audits/'.$id);
if ($ch === false) unavailable(503);
$body = '';
$format = 'html';
curl_setopt_array($ch, [
    CURLOPT_FOLLOWLOCATION => false, CURLOPT_PROTOCOLS => CURLPROTO_HTTPS,
    CURLOPT_CONNECTTIMEOUT => 3, CURLOPT_TIMEOUT => 35,
    CURLOPT_SSL_VERIFYPEER => true, CURLOPT_SSL_VERIFYHOST => 2,
    CURLOPT_WRITEFUNCTION => static function ($ch, string $chunk) use (&$body): int {
        if (strlen($body)+strlen($chunk)>6*1024*1024) return 0;
        $body .= $chunk; return strlen($chunk);
    },
]);
if ($method === 'POST') {
    if ((int)($_SERVER['CONTENT_LENGTH'] ?? 0)>2048) unavailable(413);
    $code = $_POST['code'] ?? '';
    $format = $_POST['format'] ?? 'html';
    if (!is_string($format) || !in_array($format, ['html','markdown','rgaa','pdf'], true)) unavailable(400);
    if (!is_string($code) || strlen($code)>64) unavailable(403);
    curl_setopt_array($ch, [CURLOPT_POST=>true,CURLOPT_POSTFIELDS=>http_build_query(['code'=>$code,'format'=>$format]),CURLOPT_HTTPHEADER=>['Content-Type: application/x-www-form-urlencoded','Origin: https://lesingedunumerique.fr']]);
}
$ok = curl_exec($ch);
$status = (int)curl_getinfo($ch,CURLINFO_RESPONSE_CODE);
$type = (string)curl_getinfo($ch,CURLINFO_CONTENT_TYPE);
curl_close($ch);
if ($ok !== false && $status === 200 && $method === 'POST' && $format === 'pdf' && str_starts_with($type,'application/pdf') && str_starts_with($body,'%PDF-')) {
    header('Content-Type: application/pdf');
    header('Content-Disposition: attachment; filename="regard-octet.pdf"');
    echo $body; exit;
}
if ($ok !== false && $status === 200 && $method === 'POST' && $format === 'markdown' && str_starts_with($type,'text/markdown')) {
    header('Content-Type: text/markdown; charset=utf-8');
    header('Content-Disposition: attachment; filename="regard-octet.md"');
    echo $body; exit;
}
if ($ok !== false && $status === 200 && $method === 'POST' && $format === 'rgaa' && str_starts_with($type,'application/json')) {
    header('Content-Type: application/json; charset=utf-8');
    header('Content-Disposition: attachment; filename="pre-audit-rgaa.json"');
    echo $body; exit;
}
if ($ok === false || !in_array($status,[200,403],true) || !str_starts_with($type,'text/html') || !str_contains($body,'Le Regard d’Octet')) unavailable(503);
http_response_code($status);
// Les seuls documents acceptés proviennent du gestionnaire d'audit dédié.
echo $body;
