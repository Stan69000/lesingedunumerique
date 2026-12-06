<?php
declare(strict_types=1);
header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('Cache-Control: public, max-age=60');
if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'GET') {
    header('Allow: GET'); http_response_code(405); exit;
}
$state = 'unknown';
if (function_exists('curl_init')) {
    $ch = curl_init('https://le-singe-du-numerique.betteruptime.com/index.json');
    if ($ch !== false) {
        $body = '';
        curl_setopt_array($ch, [
            CURLOPT_FOLLOWLOCATION => false,
            CURLOPT_PROTOCOLS => CURLPROTO_HTTPS,
            CURLOPT_SSL_VERIFYPEER => true,
            CURLOPT_SSL_VERIFYHOST => 2,
            CURLOPT_CONNECTTIMEOUT => 2,
            CURLOPT_TIMEOUT => 4,
            CURLOPT_HTTPHEADER => ['Accept: application/json'],
            CURLOPT_WRITEFUNCTION => static function ($ch, string $chunk) use (&$body): int {
                if (strlen($body) + strlen($chunk) > 2000000) return 0;
                $body .= $chunk;
                return strlen($chunk);
            },
        ]);
        $ok = curl_exec($ch);
        $status = (int) curl_getinfo($ch, CURLINFO_RESPONSE_CODE);
        curl_close($ch);
        if ($ok !== false && $status === 200) {
            $data = json_decode($body, true);
            $candidate = $data['data']['attributes']['aggregate_state'] ?? null;
            if (in_array($candidate, ['operational', 'degraded', 'downtime', 'maintenance'], true)) $state = $candidate;
        }
    }
}
if ($state === 'unknown') header('Cache-Control: no-store');
echo json_encode(['state' => $state]);
