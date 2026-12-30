<?php
require_once __DIR__ . '/config.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    jsonResponse(405, ['error' => 'Method not allowed']);
}

$env = loadRazorpayEnv();
$keyId = $env['RAZORPAY_KEY_ID'];
$keySecret = $env['RAZORPAY_KEY_SECRET'];

if (!$keyId || !$keySecret) {
    jsonResponse(401, ['error' => 'Razorpay credentials not configured.']);
}

$input = json_decode(file_get_contents('php://input'), true) ?: [];
$amount = isset($input['amount']) ? (int)$input['amount'] : 0;
$currency = $input['currency'] ?? 'INR';
$receipt = $input['receipt'] ?? ('rcpt_' . time());

if ($amount < 100) {
    jsonResponse(400, ['error' => 'Amount must be at least 100 paise.']);
}

$ch = curl_init('https://api.razorpay.com/v1/orders');
curl_setopt_array($ch, [
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_POST => true,
    CURLOPT_USERPWD => $keyId . ':' . $keySecret,
    CURLOPT_HTTPHEADER => ['Content-Type: application/json'],
    CURLOPT_POSTFIELDS => json_encode([
        'amount' => $amount,
        'currency' => $currency,
        'receipt' => $receipt,
    ]),
]);

$response = curl_exec($ch);
$httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
$curlErr = curl_error($ch);
curl_close($ch);

if ($response === false) {
    jsonResponse(500, ['error' => 'Razorpay request failed: ' . $curlErr]);
}

$data = json_decode($response, true);
if ($httpCode === 401) {
    jsonResponse(401, ['error' => $data['error']['description'] ?? 'Razorpay authentication failed.']);
}
if ($httpCode < 200 || $httpCode >= 300 || empty($data['id'])) {
    jsonResponse(500, ['error' => $data['error']['description'] ?? 'Failed to create Razorpay order.']);
}

jsonResponse(200, [
    'order_id' => $data['id'],
    'amount' => $data['amount'],
    'currency' => $data['currency'],
]);
