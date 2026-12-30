<?php
// Loads RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET from environment or .env outside/above public_html
function loadRazorpayEnv(): array {
    $env = [
        'RAZORPAY_KEY_ID' => getenv('RAZORPAY_KEY_ID') ?: '',
        'RAZORPAY_KEY_SECRET' => getenv('RAZORPAY_KEY_SECRET') ?: '',
    ];

    $candidates = [
        dirname(__DIR__, 2) . '/.env', // Recommended: one level above public_html
        dirname(__DIR__) . '/.env',    // Fallback: inside public_html
    ];

    foreach ($candidates as $file) {
        if (is_readable($file)) {
            $lines = file($file, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES);
            foreach ($lines as $line) {
                $line = trim($line);
                if ($line === '' || str_starts_with($line, '#') || !str_contains($line, '=')) {
                    continue;
                }
                [$k, $v] = explode('=', $line, 2);
                $k = trim($k);
                $v = trim($v, " \t\n\r\0\x0B\"'");
                if (array_key_exists($k, $env) && $env[$k] === '') {
                    $env[$k] = $v;
                }
            }
            break;
        }
    }
    return $env;
}

function jsonResponse(int $status, array $payload): void {
    http_response_code($status);
    header('Content-Type: application/json');
    echo json_encode($payload);
    exit;
}
