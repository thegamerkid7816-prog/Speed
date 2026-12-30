<?php
declare(strict_types=1);

// Sandbox only. Never expose this credential in React or a public PHP response.
function snapKey(string $directory): string
{
    $file = $directory . '/config.local.php';
    $config = is_file($file) ? require $file : [];
    return trim((string)(getenv('MIDTRANS_SANDBOX_SERVER_KEY') ?: ($config['midtrans_sandbox_server_key'] ?? '')));
}

function snapRequest(string $key, string $url, ?array $body = null): array
{
    if (!function_exists('curl_init')) throw new RuntimeException('PHP cURL required');
    $curl = curl_init($url);
    curl_setopt_array($curl, [
        CURLOPT_RETURNTRANSFER => true, CURLOPT_USERPWD => $key . ':',
        CURLOPT_CONNECTTIMEOUT => 4, CURLOPT_TIMEOUT => 10,
        CURLOPT_HTTPHEADER => ['Accept: application/json','Content-Type: application/json'],
    ]);
    if ($body !== null) curl_setopt($curl, CURLOPT_POSTFIELDS, json_encode($body, JSON_THROW_ON_ERROR));
    $raw = curl_exec($curl);
    $http = curl_getinfo($curl, CURLINFO_HTTP_CODE);
    if ($body === null && $http === 404) return [];
    if ($raw === false || $http < 200 || $http >= 300) throw new RuntimeException('Midtrans HTTP ' . $http);
    return json_decode($raw, true, 32, JSON_THROW_ON_ERROR);
}

function snapApply(PDO $pdo, string $number, array $verified): string
{
    $pdo->beginTransaction();
    $stmt = $pdo->prepare('SELECT o.* FROM orders o JOIN snap_payments s ON s.order_id=o.id WHERE o.order_number=? FOR UPDATE');
    $stmt->execute([$number]);
    $order = $stmt->fetch();
    if (!$order || $order['payment_method'] === 'cash-on-delivery') {
        $pdo->rollBack();
        throw new RuntimeException('Unknown Snap order');
    }
    $current = $order['payment_status'];
    if ($verified && (($verified['order_id'] ?? '') !== $number ||
        ($verified['currency'] ?? '') !== 'IDR' || !is_numeric($verified['gross_amount'] ?? null) ||
        (float)$verified['gross_amount'] !== (float)$order['total'])) {
        $pdo->rollBack();
        throw new RuntimeException('Unexpected Midtrans payment details');
    }
    $state = $verified['transaction_status'] ?? 'pending';
    $paid = $state === 'settlement' || ($state === 'capture' && ($verified['fraud_status'] ?? '') === 'accept');
    $paid = $paid && ($verified['fraud_status'] ?? 'accept') === 'accept';
    // A declined attempt can be retried within the same Snap session.
    if ($current === 'Menunggu' && $order['status'] !== 'Dibatalkan') {
        if ($paid) {
            $pdo->prepare("UPDATE orders SET payment_status='Dibayar', paid_at=NOW(),
                status=IF(status='Menunggu','Diproses',status) WHERE id=?")->execute([$order['id']]);
            $current = 'Dibayar';
        } elseif (in_array($state, ['cancel','expire','failure'], true) && $order['status'] === 'Menunggu') {
            $pdo->prepare("UPDATE orders SET payment_status='Gagal',status='Dibatalkan' WHERE id=?")->execute([$order['id']]);
            $pdo->prepare('UPDATE products p JOIN order_items i ON i.product_id=p.id
                SET p.stock=p.stock+i.quantity WHERE i.order_id=?')->execute([$order['id']]);
            $current = 'Gagal';
        }
    }
    $pdo->prepare('UPDATE snap_payments SET checked_at=NOW() WHERE order_id=?')->execute([$order['id']]);
    $pdo->commit();
    return $current;
}

function snapRoute(PDO $pdo, string $route, string $directory): never
{
    requireMethod('POST');
    $key = snapKey($directory);
    $input = requestBody();
    if ($route === 'snap/sync') {
        requireAdmin();
        if (!$key) respond(200, ['configured'=>false]);
        $number = $pdo->query("SELECT o.order_number FROM snap_payments s JOIN orders o ON o.id=s.order_id
            WHERE o.payment_status='Menunggu' AND o.status<>'Dibatalkan'
              AND (s.checked_at IS NULL OR s.checked_at < DATE_SUB(NOW(),INTERVAL 10 SECOND))
            ORDER BY s.checked_at, o.id LIMIT 1")->fetchColumn();
        if (!$number) respond(200, ['configured'=>true]);
    } elseif ($route === 'snap/notify') {
        $number = textValue($input,'order_id',30);
        $signature = hash('sha512', $number . ($input['status_code'] ?? '') . ($input['gross_amount'] ?? '') . $key);
        if (!$key || !hash_equals($signature, (string)($input['signature_key'] ?? ''))) {
            respond(403, ['error'=>'Notifikasi tidak valid.']);
        }
    } elseif (in_array($route,['snap/start','snap/check'],true)) {
        $number = textValue($input,'number',30);
        $user = currentUser();
        $order = findOrder($pdo,$number,$user ? (int)$user['id'] : null,$input['accessToken'] ?? null);
        if (!$order || $order['payment_method'] === 'cash-on-delivery') respond(404,['error'=>'Pesanan online tidak ditemukan.']);
        if (!$key) respond(503,['error'=>'Midtrans Sandbox belum diatur. Hubungi admin DAPO.']);
        if ($order['payment_status'] !== 'Menunggu' || $order['status']==='Dibatalkan') {
            respond(200,['paymentStatus'=>$order['status']==='Dibatalkan' ? 'Gagal' : $order['payment_status']]);
        }
    } else {
        respond(404,['error'=>'Rute tidak tersedia.']);
    }
    session_write_close();
    try {
        if ($route === 'snap/start') {
            $pdo->beginTransaction();
            $lock = $pdo->prepare("SELECT id FROM orders WHERE id=? AND payment_status='Menunggu' AND status='Menunggu' FOR UPDATE");
            $lock->execute([$order['id']]);
            if (!$lock->fetchColumn()) {
                $pdo->rollBack();
                respond(409,['error'=>'Pesanan tidak dapat dibayar.']);
            }
            $saved = $pdo->prepare('SELECT redirect_url FROM snap_payments WHERE order_id=?');
            $saved->execute([$order['id']]);
            $url = $saved->fetchColumn();
            if (!$url) {
                $result = snapRequest($key,'https://app.sandbox.midtrans.com/snap/v1/transactions',[
                    'transaction_details'=>['order_id'=>$number,'gross_amount'=>(int)$order['total']],
                    'enabled_payments'=>$order['payment_method']==='bank-transfer' ? ['bank_transfer'] : ['gopay','shopeepay','qris'],
                ]);
                $url = $result['redirect_url'] ?? '';
                if (!str_starts_with($url,'https://app.sandbox.midtrans.com/')) throw new RuntimeException('Invalid Snap URL');
                $pdo->prepare('INSERT INTO snap_payments(order_id,redirect_url) VALUES (?,?)')->execute([$order['id'],$url]);
            }
            $pdo->commit();
            respond(200,['url'=>$url]);
        }
        $exists = $pdo->prepare('SELECT s.order_id FROM snap_payments s JOIN orders o ON o.id=s.order_id WHERE o.order_number=?');
        $exists->execute([$number]);
        if (!$exists->fetchColumn()) respond(200,['paymentStatus'=>'Menunggu','started'=>false]);
        $verified = snapRequest($key,'https://api.sandbox.midtrans.com/v2/' . rawurlencode($number) . '/status');
        if (!$verified && $route === 'snap/notify') respond(503,['error'=>'Coba lagi.']);
        respond(200,['paymentStatus'=>snapApply($pdo,$number,$verified),'started'=>true]);
    } catch (Throwable $error) {
        if ($pdo->inTransaction()) $pdo->rollBack();
        error_log('Snap sandbox request failed: ' . $error->getMessage());
        respond(502,['error'=>'Midtrans belum dapat dihubungi. Periksa kembali pembayaran sebelum mencoba lagi.']);
    }
}
