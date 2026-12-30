<?php
require_once __DIR__ . '/config.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    jsonResponse(405, ['error' => 'Method not allowed']);
}

$env = loadRazorpayEnv();
$keySecret = $env['RAZORPAY_KEY_SECRET'];

if (!$keySecret) {
    jsonResponse(401, ['error' => 'Razorpay secret not configured.']);
}

$input = json_decode(file_get_contents('php://input'), true) ?: [];
$orderId = $input['razorpay_order_id'] ?? '';
$paymentId = $input['razorpay_payment_id'] ?? '';
$signature = $input['razorpay_signature'] ?? '';

if (!$orderId || !$paymentId || !$signature) {
    jsonResponse(400, ['verified' => false, 'error' => 'Missing required payment verification fields.']);
}

$expected = hash_hmac('sha256', $orderId . '|' . $paymentId, $keySecret);
if (!hash_equals($expected, $signature)) {
    jsonResponse(400, ['verified' => false, 'error' => 'Invalid payment signature.']);
}

jsonResponse(200, [
    'verified' => true,
    'order_id' => $orderId,
    'payment_id' => $paymentId,
]);
