<?php
declare(strict_types=1);

$backendDb = dirname(__DIR__, 2) . '/backend/db.php';
if (!file_exists($backendDb)) {
    $backendDb = dirname(__DIR__) . '/backend/db.php';
}
require_once $backendDb;
require_once __DIR__ . '/commerce.php';
require_once __DIR__ . '/snap.php';

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

session_name('dapo_session');
session_set_cookie_params([
    'lifetime' => 0,
    'path' => '/',
    'secure' => isset($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off',
    'httponly' => true,
    'samesite' => 'Lax',
]);
session_start();

function respond(int $status, array $data): never
{
    http_response_code($status);
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function requestBody(int $limit = 1_000_000): array
{
    $raw = file_get_contents('php://input');
    if ($raw === false || strlen($raw) > $limit) {
        respond(413, ['error' => 'Request body is too large.']);
    }
    $decoded = json_decode($raw, true);
    if (!is_array($decoded)) {
        respond(400, ['error' => 'A JSON request body is required.']);
    }
    return $decoded;
}

function requireMethod(string $expected): void
{
    if (($_SERVER['REQUEST_METHOD'] ?? '') !== $expected) {
        header('Allow: ' . $expected);
        respond(405, ['error' => 'Method not allowed.']);
    }
}

function currentUser(): ?array
{
    return isset($_SESSION['user']) && is_array($_SESSION['user']) ? $_SESSION['user'] : null;
}

function requireUser(): array
{
    $user = currentUser();
    if ($user === null) {
        respond(401, ['error' => 'Silakan masuk terlebih dahulu.']);
    }
    return $user;
}

function requireAdmin(): array
{
    $user = requireUser();
    if (($user['role'] ?? '') !== 'admin') {
        respond(403, ['error' => 'Akses administrator diperlukan.']);
    }
    return $user;
}

function textValue(array $input, string $key, int $maxLength, bool $required = true): string
{
    $value = trim((string) ($input[$key] ?? ''));
    if (($required && $value === '') || mb_strlen($value) > $maxLength) {
        respond(422, ['error' => "Kolom {$key} wajib diisi dan maksimal {$maxLength} karakter."]);
    }
    return $value;
}

function slugValue(array $input, string $key = 'slug'): string
{
    $slug = strtolower(trim((string) ($input[$key] ?? '')));
    if (!preg_match('/^[a-z0-9]+(?:-[a-z0-9]+)*$/', $slug) || strlen($slug) > 100) {
        respond(422, ['error' => "Nilai {$key} tidak valid."]);
    }
    return $slug;
}

function publicUser(array $user): array
{
    return [
        'id' => (int) $user['id'],
        'name' => $user['name'],
        'email' => $user['email'],
        'phone' => $user['phone'],
        'role' => $user['role'],
    ];
}

function categoryRows(PDO $pdo, bool $includeInactive): array
{
    $sql = 'SELECT c.slug, c.name, c.description, c.image_key AS image, c.active,
                   COUNT(CASE WHEN p.active=1 THEN p.id END) AS product_count
            FROM categories c
            LEFT JOIN products p ON p.category_id = c.id
            ' . ($includeInactive ? '' : 'WHERE c.active = 1') . '
            GROUP BY c.id ORDER BY c.name';
    $rows = $pdo->query($sql)->fetchAll();
    return array_map(static function (array $row): array {
        $row['active'] = (bool) $row['active'];
        $row['product_count'] = (int) $row['product_count'];
        return $row;
    }, $rows);
}

function productRows(PDO $pdo, bool $includeInactive, ?string $categorySlug = null): array
{
    $conditions = [];
    $parameters = [];
    if (!$includeInactive) {
        $conditions[] = 'p.active = 1 AND c.active = 1';
    }
    if ($categorySlug !== null && $categorySlug !== '') {
        $conditions[] = 'c.slug = :category';
        $parameters['category'] = $categorySlug;
    }
    $where = $conditions ? 'WHERE ' . implode(' AND ', $conditions) : '';
    $statement = $pdo->prepare(
        'SELECT p.id, p.slug, p.name, p.description, p.ingredients, p.tools, p.steps, p.price, p.stock, p.image_key AS image, p.active,
                c.slug AS category_slug, c.name AS category,
                (SELECT ROUND(AVG(r.rating),1) FROM reviews r WHERE r.product_id=p.id) AS rating,
                (SELECT COUNT(*) FROM reviews r WHERE r.product_id=p.id) AS reviewCount
         FROM products p JOIN categories c ON c.id = p.category_id ' . $where . '
         ORDER BY p.created_at DESC, p.id DESC',
    );
    $statement->execute($parameters);
    return array_map(static function (array $row): array {
        $row['id'] = (int) $row['id'];
        $row['price'] = (float) $row['price'];
        $row['stock'] = (int) $row['stock'];
        $row['active'] = (bool) $row['active'];
        return $row;
    }, $statement->fetchAll());
}

function orderRows(PDO $pdo, ?int $userId, ?int $orderId = null): array
{
    $sql = 'SELECT o.*, oi.product_name, oi.image_key, oi.quantity, oi.unit_price, kit.slug AS item_slug,
                  EXISTS(SELECT 1 FROM reviews r WHERE r.order_id=o.id AND r.product_id=oi.product_id AND r.user_id=o.user_id) AS reviewed
            FROM orders o
            LEFT JOIN order_items oi ON oi.order_id = o.id LEFT JOIN products kit ON kit.id = oi.product_id';
    $parameters = [];
    if ($userId !== null) {
        $sql .= ' WHERE o.user_id = :user_id';
        $parameters['user_id'] = $userId;
    }
    if ($orderId !== null) {
        $sql .= ($userId === null ? ' WHERE' : ' AND') . ' o.id = :order_id';
        $parameters['order_id'] = $orderId;
    }
    $sql .= ' ORDER BY o.created_at DESC, o.id DESC, oi.id';

    $statement = $pdo->prepare($sql);
    $statement->execute($parameters);
    $orders = [];
    foreach ($statement->fetchAll() as $row) {
        $id = (int) $row['id'];
        if (!isset($orders[$id])) {
            $paymentLabels = [
                'bank-transfer' => 'Transfer bank',
                'e-wallet' => 'E-wallet',
                'cash-on-delivery' => 'Bayar di tempat',
            ];
            $orders[$id] = [
                'id' => $row['order_number'],
                'customer' => $row['customer_name'],
                'email' => $row['customer_email'],
                'phone' => $row['customer_phone'],
                'product' => '',
                'image' => '',
                'items' => [],
                'saleDay' => substr($row['paid_at'] ?? $row['created_at'], 0, 10),
                'orderDay' => substr($row['created_at'], 0, 10),
                'orderedAt' => date('d M Y, H:i', strtotime($row['created_at'])),
                'total' => (float) $row['total'],
                'subtotal' => (float) $row['subtotal'],
                'delivery' => (float) $row['delivery_fee'],
                'status' => $row['status'],
                'paymentStatus' => $row['payment_status'],
                'online' => $row['payment_method'] !== 'cash-on-delivery',
                'paymentMethod' => $paymentLabels[$row['payment_method']] ?? $row['payment_method'],
                'address' => $row['address'] . ', ' . $row['city'] . ' ' . $row['postal_code'],
                'deliveryNote' => $row['delivery_note'],
            ];
        }
        if ($row['product_name'] !== null) {
            $orders[$id]['items'][] = [
                'name' => $row['product_name'],
                'slug' => $row['item_slug'],
                'reviewed' => (bool)$row['reviewed'],
                'price' => (float)$row['unit_price'],
                'image' => $row['image_key'],
                'quantity' => (int) $row['quantity'],
            ];
            if ($orders[$id]['product'] === '') {
                $orders[$id]['product'] = $row['product_name'];
                $orders[$id]['image'] = $row['image_key'];
            } elseif (count($orders[$id]['items']) > 1) {
                $orders[$id]['product'] = count($orders[$id]['items']) . ' produk';
            }
        }
    }
    return array_values($orders);
}

function findOrder(PDO $pdo, string $number, ?int $userId, ?string $guestToken = null, bool $isAdmin = false): ?array
{
    $statement = $pdo->prepare('SELECT * FROM orders WHERE order_number = :number');
    $statement->execute(['number' => $number]);
    $order = $statement->fetch();
    if (!$order) {
        return null;
    }
    if ($isAdmin) return $order;
    if ($userId !== null) {
        return (int) $order['user_id'] === $userId ? $order : null;
    }
    if ($guestToken === null || !$order['guest_token_hash']
        || !hash_equals($order['guest_token_hash'], hash('sha256', $guestToken))) {
        return null;
    }
    return $order;
}

try {
    $route = trim((string) ($_GET['route'] ?? ''), '/');
    $method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
    $pdo = database();
    $pdo->exec("SET time_zone = '+07:00'");
    if (str_starts_with($route, 'snap/')) {
        snapRoute($pdo, $route, dirname($backendDb));
    }
    if ($route === 'admin/customers') {
        requireAdmin();
        requireMethod('GET');
        $rows = $pdo->query("SELECT u.id, u.name, u.email, u.phone, DATE(u.created_at) AS joined,
            IF(m.status='Aktif' AND m.next_billing<=CURRENT_DATE,'Nonaktif',m.status) AS membership,
            COUNT(o.id) AS orders, MAX(o.created_at) AS lastOrder,
            COALESCE(SUM(IF(o.payment_status='Dibayar' AND o.status<>'Dibatalkan',o.total,0)),0) AS spend
            FROM users u LEFT JOIN memberships m ON m.user_id=u.id
            LEFT JOIN orders o ON o.user_id=u.id WHERE u.role='customer'
            GROUP BY u.id,u.name,u.email,u.phone,u.created_at,m.status,m.next_billing ORDER BY u.created_at DESC")->fetchAll();
        respond(200, ['customers' => $rows]);
    }
    if ($route === 'admin/reviews') {
        requireAdmin();
        requireMethod('GET');
        $rows = $pdo->query("SELECT r.id, r.rating, r.comment, r.created_at AS posted, u.name AS customer,
            o.order_number AS number, p.name AS product, p.slug
            FROM reviews r JOIN users u ON u.id=r.user_id JOIN products p ON p.id=r.product_id
            JOIN orders o ON o.id=r.order_id ORDER BY r.created_at DESC, r.id DESC")->fetchAll();
        respond(200, ['reviews' => $rows]);
    }
    if ($route === 'commerce') {
        requireMethod('GET');
        $user = currentUser();
        $member = memberFor($pdo, $user);
        respond(200, ['rates' => deliveryRates(), 'freeFrom' => FREE_DELIVERY,
            'customer' => ($user['role'] ?? '') === 'customer', 'member' => $member,
            'discount' => memberDiscount($member)]);
    }
    if ($route === 'membership/request') {
        requireMethod('POST');
        $user = requireUser();
        if ($user['role'] !== 'customer') respond(403, ['error' => 'Gunakan akun pelanggan.']);
        $input = requestBody();
        $reference = textValue($input, 'reference', 80);
        if (!preg_match('/^[A-Za-z0-9._-]{5,80}$/D', $reference)) {
            respond(422, ['error' => 'Nomor referensi transfer tidak valid.']);
        }
        $pdo->beginTransaction();
        $price = $pdo->query('SELECT monthly_price FROM membership_plan WHERE id=1 FOR UPDATE')->fetchColumn();
        if ($price === false || !is_numeric($input['price'] ?? null) || (float)$price !== (float)$input['price']) {
            $pdo->rollBack();
            respond(409, ['error' => 'Harga berubah. Muat ulang halaman.']);
        }
        $check = $pdo->prepare("SELECT id, status, next_billing FROM memberships WHERE user_id=? FOR UPDATE");
        $check->execute([$user['id']]);
        $existing = $check->fetch();
        if ($existing && ($existing['status'] === 'Menunggu' || (memberFor($pdo, $user)['status'] ?? '') === 'Aktif')) {
            $pdo->rollBack();
            respond(409, ['error' => 'Keanggotaan aktif atau sedang diverifikasi.']);
        }
        try {
            $sql = $existing
                ? "UPDATE memberships SET payment_reference=?, requested_price=?, status='Menunggu', next_billing=NULL WHERE user_id=?"
                : "INSERT INTO memberships (payment_reference, requested_price, user_id, status, joined_at) VALUES (?,?,?,'Menunggu',CURRENT_DATE)";
            $pdo->prepare($sql)->execute([$reference, $price, $user['id']]);
            $pdo->commit();
        } catch (PDOException $exception) {
            $pdo->rollBack();
            if ($exception->getCode() === '23000') respond(409, ['error' => 'Referensi sudah digunakan.']);
            throw $exception;
        }
        respond(201, ['status' => 'Menunggu']);
    }

    if ($route === 'health') {
        requireMethod('GET');
        respond(200, ['status' => 'ok']);
    }

    if ($route === 'auth/me') {
        requireMethod('GET');
        $user = currentUser();
        respond(200, ['user' => $user === null ? null : publicUser($user)]);
    }

    if ($route === 'auth/register' || $route === 'auth/login' || $route === 'auth/admin-login') {
        requireMethod('POST');
        $input = requestBody();
        if ($route === 'auth/register') {
            $name = textValue($input, 'name', 100);
            $email = strtolower(textValue($input, 'email', 190));
            $phone = textValue($input, 'phone', 30);
            $password = (string) ($input['password'] ?? '');
            if (!filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($password) < 8 || strlen($password) > 200) {
                respond(422, ['error' => 'Email tidak valid atau kata sandi kurang dari 8 karakter.']);
            }
            $statement = $pdo->prepare(
                "INSERT INTO users (name, email, phone, password_hash, role)
                 VALUES (:name, :email, :phone, :password_hash, 'customer')",
            );
            try {
                $statement->execute([
                    'name' => $name,
                    'email' => $email,
                    'phone' => $phone,
                    'password_hash' => password_hash($password, PASSWORD_DEFAULT),
                ]);
            } catch (PDOException $error) {
                if ($error->getCode() === '23000') {
                    respond(409, ['error' => 'Email tersebut sudah terdaftar.']);
                }
                throw $error;
            }
            $userId = (int) $pdo->lastInsertId();
            $statement = $pdo->prepare('SELECT * FROM users WHERE id = :id');
            $statement->execute(['id' => $userId]);
            $user = $statement->fetch();
        } else {
            $email = strtolower(textValue($input, 'email', 190));
            $password = (string) ($input['password'] ?? '');
            $statement = $pdo->prepare('SELECT * FROM users WHERE email = :email LIMIT 1');
            $statement->execute(['email' => $email]);
            $user = $statement->fetch();
            $expectedRole = $route === 'auth/admin-login' ? 'admin' : 'customer';
            if (!$user || $user['role'] !== $expectedRole || !password_verify($password, $user['password_hash'])) {
                respond(401, ['error' => 'Email atau kata sandi tidak sesuai.']);
            }
        }
        session_regenerate_id(true);
        $_SESSION['user'] = publicUser($user);
        respond(200, ['user' => publicUser($user)]);
    }

    if ($route === 'auth/logout') {
        requireMethod('POST');
        $_SESSION = [];
        session_destroy();
        respond(200, ['message' => 'Anda telah keluar.']);
    }

    if ($route === 'auth/password') {
        requireMethod('POST');
        $user = requireUser();
        $input = requestBody();
        $currentPassword = (string) ($input['currentPassword'] ?? '');
        $newPassword = (string) ($input['newPassword'] ?? '');
        if (strlen($newPassword) < 8 || strlen($newPassword) > 200) {
            respond(422, ['error' => 'Kata sandi baru harus berisi 8 hingga 200 karakter.']);
        }
        $statement = $pdo->prepare('SELECT password_hash FROM users WHERE id = :id');
        $statement->execute(['id' => $user['id']]);
        $passwordHash = $statement->fetchColumn();
        if (!$passwordHash || !password_verify($currentPassword, $passwordHash)) {
            respond(401, ['error' => 'Kata sandi saat ini tidak sesuai.']);
        }
        $statement = $pdo->prepare('UPDATE users SET password_hash = :password WHERE id = :id');
        $statement->execute(['password' => password_hash($newPassword, PASSWORD_DEFAULT), 'id' => $user['id']]);
        respond(200, ['message' => 'Kata sandi berhasil diperbarui.']);
    }

    if ($route === 'profile') {
        $user = requireUser();
        $statement = $pdo->prepare('SELECT id, name, email, phone, address FROM users WHERE id = :id');
        if ($method === 'GET') {
            $statement->execute(['id' => $user['id']]);
            respond(200, ['profile' => $statement->fetch()]);
        }
        if ($method === 'PUT') {
            $input = requestBody();
            $name = textValue($input, 'name', 100);
            $email = strtolower(textValue($input, 'email', 190));
            $phone = textValue($input, 'phone', 30, false);
            $address = textValue($input, 'address', 500, false);
            if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
                respond(422, ['error' => 'Email tidak valid.']);
            }
            try {
                $pdo->beginTransaction();
                $statement = $pdo->prepare('UPDATE users SET name = :name, email = :email, phone = :phone, address = :address WHERE id = :id');
                $statement->execute(['name' => $name, 'email' => $email, 'phone' => $phone, 'address' => $address, 'id' => $user['id']]);
                $statement = $pdo->prepare('SELECT id FROM users WHERE id = :id');
                $statement->execute(['id' => $user['id']]);
                $pdo->commit();
            } catch (PDOException $error) {
                if ($pdo->inTransaction()) {
                    $pdo->rollBack();
                }
                if ($error->getCode() === '23000') {
                    respond(409, ['error' => 'Email tersebut sudah digunakan.']);
                }
                throw $error;
            }
            $_SESSION['user']['name'] = $name;
            $_SESSION['user']['email'] = $email;
            $_SESSION['user']['phone'] = $phone;
            respond(200, ['profile' => ['id' => (int) $user['id'], 'name' => $name, 'email' => $email, 'phone' => $phone, 'address' => $address]]);
        }
        header('Allow: GET, PUT');
        respond(405, ['error' => 'Method not allowed.']);
    }

    if ($route === 'categories') {
        if ($method === 'GET') {
            $admin = currentUser() !== null && currentUser()['role'] === 'admin';
            respond(200, ['categories' => categoryRows($pdo, $admin)]);
        }
        requireAdmin();
        if ($method === 'POST' || $method === 'PUT') {
            $input = requestBody();
            $slug = slugValue($input);
            $name = textValue($input, 'name', 80);
            $description = textValue($input, 'description', 255, false);
            $image = slugValue($input, 'image');
            $active = !empty($input['active']) ? 1 : 0;
            try {
                if ($method === 'POST') {
                    $statement = $pdo->prepare('INSERT INTO categories (slug, name, description, image_key, active) VALUES (:slug, :name, :description, :image, :active)');
                } else {
                    $oldSlug = slugValue($_GET, 'slug');
                    $statement = $pdo->prepare('UPDATE categories SET slug = :slug, name = :name, description = :description, image_key = :image, active = :active WHERE slug = :old_slug');

                }
                $statement->execute(['slug' => $slug, 'name' => $name, 'description' => $description, 'image' => $image, 'active' => $active,
                    ...($method === 'PUT' ? ['old_slug' => $oldSlug] : [])]);
            } catch (PDOException $error) {
                if ($error->getCode() === '23000') {
                    respond(409, ['error' => 'Slug atau nama kategori sudah digunakan.']);
                }
                throw $error;
            }
            respond($method === 'POST' ? 201 : 200, ['categories' => categoryRows($pdo, true)]);
        }
        if ($method === 'DELETE') {
            $slug = slugValue($_GET, 'slug');
            $statement = $pdo->prepare('DELETE FROM categories WHERE slug = :slug');
            try {
                $statement->execute(['slug' => $slug]);
            } catch (PDOException $error) {
                if ($error->getCode() === '23000') {
                    respond(409, ['error' => 'Kategori masih memiliki produk. Pindahkan produk terlebih dahulu.']);
                }
                throw $error;
            }
            respond(200, ['categories' => categoryRows($pdo, true)]);
        }
        header('Allow: GET, POST, PUT, DELETE');
        respond(405, ['error' => 'Method not allowed.']);
    }

    if ($route === 'product-image') {
        requireMethod('GET');
        $key = slugValue($_GET, 'image');
        $statement = $pdo->prepare('SELECT mime, content FROM product_images WHERE image_key=?');
        $statement->execute([$key]);
        $photo = $statement->fetch();
        if (!$photo) respond(404, ['error' => 'Gambar tidak ditemukan.']);
        header('Content-Type: ' . $photo['mime']);
        header('X-Content-Type-Options: nosniff');
        header('Cache-Control: public, max-age=31536000, immutable');
        echo $photo['content'];
        exit;
    }

    if ($route === 'products') {
        if ($method === 'GET') {
            $admin = currentUser() !== null && currentUser()['role'] === 'admin';
            $category = isset($_GET['category']) ? trim((string) $_GET['category']) : null;
            respond(200, ['products' => productRows($pdo, $admin, $category)]);
        }
        requireAdmin();
        if ($method === 'POST' || $method === 'PUT') {
            $input = requestBody(3_000_000);
            $slug = slugValue($input);
            $name = textValue($input, 'name', 100);
            $description = textValue($input, 'description', 500, true);
            $recipe = [];
            foreach (['ingredients','tools','steps'] as $field) {
                $recipe[$field] = array_key_exists($field, $input) ? textValue($input, $field, 8000, false) : null;
            }
            $category = slugValue($input, 'category');
            $image = slugValue($input, 'image');
            $price = filter_var($input['price'] ?? null, FILTER_VALIDATE_FLOAT);
            $stock = filter_var($input['stock'] ?? null, FILTER_VALIDATE_INT);
            $photo = null;
            if (isset($input['photo'])) {
                $photo = is_string($input['photo']) ? base64_decode($input['photo'], true) : false;
                $info = $photo ? @getimagesizefromstring($photo) : false;
                if (!$info || strlen($photo) > 2097152 || $info[0] * $info[1] > 24000000
                    || !in_array($info['mime'], ['image/jpeg','image/png','image/webp'], true)) {
                    respond(422, ['error' => 'Gunakan JPG, PNG, atau WebP maksimal 2 MB dan 24 MP.']);
                }
                $image = 'photo-' . hash('sha256', $photo);
            } elseif (str_starts_with($image, 'photo-')) {
                $check = $pdo->prepare('SELECT 1 FROM product_images WHERE image_key=?');
                $check->execute([$image]);
                if (!$check->fetchColumn()) respond(422, ['error' => 'Gambar tidak ditemukan.']);
            }
            if ($price === false || $price < 0 || $price > 9999999999 || $stock === false || $stock < 0 || $stock > 2147483647) {
                respond(422, ['error' => 'Harga atau stok tidak valid.']);
            }
            $active = !empty($input['active']) ? 1 : 0;
            $statement = $pdo->prepare('SELECT id FROM categories WHERE slug = :slug');
            $statement->execute(['slug' => $category]);
            $categoryId = $statement->fetchColumn();
            if (!$categoryId) {
                respond(422, ['error' => 'Kategori produk tidak ditemukan.']);
            }
            $pdo->beginTransaction();
            try {
                if ($method === 'PUT') {
                    $oldSlug = slugValue($_GET);
                    $existing = $pdo->prepare('SELECT stock FROM products WHERE slug=? FOR UPDATE');
                    $existing->execute([$oldSlug]);
                    $currentStock = $existing->fetchColumn();
                    if ($currentStock === false || (int)$currentStock !== ($input['previousStock'] ?? null)) {
                        $pdo->rollBack();
                        respond(409, ['error' => 'Stok berubah. Muat ulang sebelum menyimpan.']);
                    }
                }
                if ($photo !== null) {
                    $pdo->prepare('INSERT IGNORE INTO product_images (image_key,mime,content) VALUES (?,?,?)')
                        ->execute([$image, $info['mime'], $photo]);
                }
                if ($method === 'POST') {
                    $statement = $pdo->prepare('INSERT INTO products (category_id, slug, name, description, price, stock, image_key, active, ingredients, tools, steps) VALUES (:category, :slug, :name, :description, :price, :stock, :image, :active, :ingredients, :tools, :steps)');
                } else {
                    $oldSlug = slugValue($_GET, 'slug');
                    $statement = $pdo->prepare('UPDATE products SET ingredients=COALESCE(:ingredients,ingredients), tools=COALESCE(:tools,tools), steps=COALESCE(:steps,steps), category_id = :category, slug = :slug, name = :name, description = :description, price = :price, stock = :stock, image_key = :image, active = :active WHERE slug = :old_slug');

                }
                $statement->execute([
                    'category' => $categoryId,
                    'slug' => $slug,
                    'name' => $name,
                    'description' => $description,
                    'price' => $price,
                    ...$recipe,
                    'stock' => $stock,
                    ...($method === 'PUT' ? ['old_slug' => $oldSlug] : []),
                    'image' => $image,
                    'active' => $active,
                ]);
                $pdo->commit();
            } catch (PDOException $error) {
                $pdo->rollBack();
                if ($error->getCode() === '23000') {
                    respond(409, ['error' => 'Slug produk sudah digunakan.']);
                }
                throw $error;
            }
            respond($method === 'POST' ? 201 : 200, ['products' => productRows($pdo, true)]);
        }
        if ($method === 'DELETE') {
            $slug = slugValue($_GET, 'slug');
            $statement = $pdo->prepare('DELETE FROM products WHERE slug = :slug');
            $statement->execute(['slug' => $slug]);
            respond(200, ['products' => productRows($pdo, true)]);
        }
        header('Allow: GET, POST, PUT, DELETE');
        respond(405, ['error' => 'Method not allowed.']);
    }

    if ($route === 'orders') {
        if ($method === 'GET') {
            if (isset($_GET['number'])) {
                $user = currentUser();
                $number = textValue($_GET, 'number', 30);
                $token = isset($_GET['accessToken']) ? trim((string) $_GET['accessToken']) : null;
                $order = findOrder(
                    $pdo,
                    $number,
                    $user && $user['role'] !== 'admin' ? (int) $user['id'] : null,
                    $token,
                    $user !== null && $user['role'] === 'admin',
                );
                if (!$order) {
                    respond(404, ['error' => 'Pesanan tidak ditemukan.']);
                }
                // findOrder has verified ownership, admin access or the guest token.
                $orders = orderRows($pdo, null, (int)$order['id']);
                respond(200, ['order' => $orders[0]]);
            }
            $user = requireUser();
            respond(200, ['orders' => orderRows($pdo, $user['role'] === 'admin' ? null : (int) $user['id'])]);
        }
        if ($method === 'POST') {
            $user = currentUser();
            $input = requestBody();
            $details = $input['details'] ?? [];
            $items = $input['items'] ?? [];
            if (!is_array($details) || !is_array($items) || count($items) < 1 || count($items) > 50) {
                respond(422, ['error' => 'Keranjang pesanan tidak valid.']);
            }
            $name = textValue($details, 'name', 100);
            $email = strtolower(textValue($details, 'email', 190));
            $phone = textValue($details, 'phone', 30);
            $address = textValue($details, 'address', 500);
            $city = textValue($details, 'city', 100);
            $postalCode = textValue($details, 'postalCode', 20);
            $district = textValue($details, 'district', 60);
            $rates = deliveryRates();
            if ($city !== 'Kota Bandung' || !isset($rates[$district]) || !preg_match('/^40[1-6][0-9]{2}$/D', $postalCode)) {
                respond(422, ['error' => 'Pilih kecamatan dan kode pos Kota Bandung yang valid.']);
            }
            $city = $district . ', Kota Bandung';
            $discount = memberDiscount(memberFor($pdo, $user));
            $deliveryNote = textValue($details, 'deliveryNote', 500, false);
            $payment = (string) ($details['payment'] ?? '');
            if (!filter_var($email, FILTER_VALIDATE_EMAIL) || !in_array($payment, ['bank-transfer', 'e-wallet', 'cash-on-delivery'], true)) {
                respond(422, ['error' => 'Email atau metode pembayaran tidak valid.']);
            }
            $pdo->beginTransaction();
            try {
                $guestToken = bin2hex(random_bytes(32));
                $resolvedItems = [];
                $seen = [];
                $subtotal = 0.0;
                foreach ($items as $item) {
                    if (!is_array($item)) {
                        respond(422, ['error' => 'Item pesanan tidak valid.']);
                    }
                    $slug = slugValue($item);
                    if (isset($seen[$slug])) respond(422, ['error' => 'Produk duplikat.']);
                    $seen[$slug] = true;
                    $quantity = filter_var($item['quantity'] ?? null, FILTER_VALIDATE_INT);
                    if ($quantity === false || $quantity < 1 || $quantity > 99) {
                        respond(422, ['error' => 'Jumlah produk tidak valid.']);
                    }
                    $statement = $pdo->prepare('SELECT id, slug, name, price, stock, image_key FROM products WHERE slug = :slug AND active = 1 FOR UPDATE');
                    $statement->execute(['slug' => $slug]);
                    $product = $statement->fetch();
                    if (!$product) {
                        respond(422, ['error' => "Produk {$slug} tidak tersedia."]);
                    }
                    if ((int) $product['stock'] < $quantity) {
                        respond(409, ['error' => "Stok {$product['name']} tidak mencukupi."]);
                    }
                    $unitPrice = round((float)$product['price'] * (100 - $discount) / 100);
                    $subtotal += $unitPrice * $quantity;
                    $resolvedItems[] = [$product, $quantity, $unitPrice];
                }
                $delivery = $subtotal >= FREE_DELIVERY ? 0 : $rates[$district];
                if (!is_numeric($input['expectedTotal'] ?? null) || (float)$input['expectedTotal'] !== $subtotal + $delivery) {
                    $pdo->rollBack();
                    respond(409, ['error' => 'Total berubah. Muat ulang untuk memeriksa harga dan ongkir terbaru.']);
                }
                $number = 'DP-' . strtoupper(bin2hex(random_bytes(5)));
                $statement = $pdo->prepare(
                    'INSERT INTO orders (order_number, user_id, guest_token_hash, customer_name, customer_email, customer_phone, address, city, postal_code, delivery_note, payment_method, subtotal, delivery_fee, total)
                     VALUES (:number, :user, :guest_token_hash, :name, :email, :phone, :address, :city, :postal, :note, :payment, :subtotal, :delivery, :total)',
                );
                $statement->execute([
                    'number' => $number,
                    'user' => $user ? (int) $user['id'] : null,
                    'guest_token_hash' => $user ? null : hash('sha256', $guestToken),
                    'name' => $name,
                    'email' => $email,
                    'phone' => $phone,
                    'address' => $address,
                    'city' => $city,
                    'postal' => $postalCode,
                    'note' => $deliveryNote,
                    'payment' => $payment,
                    'subtotal' => $subtotal,
                    'delivery' => $delivery,
                    'total' => $subtotal + $delivery,
                ]);
                $orderId = (int) $pdo->lastInsertId();
                $itemStatement = $pdo->prepare('INSERT INTO order_items (order_id, product_id, product_name, image_key, unit_price, quantity) VALUES (:order, :product, :name, :image, :price, :quantity)');
                $stockStatement = $pdo->prepare('UPDATE products SET stock = stock - :quantity WHERE id = :id');
                foreach ($resolvedItems as [$product, $quantity, $unitPrice]) {
                    $itemStatement->execute([
                        'order' => $orderId,
                        'product' => $product['id'],
                        'name' => $product['name'],
                        'image' => $product['image_key'],
                        'price' => $unitPrice,
                        'quantity' => $quantity,
                    ]);
                    $stockStatement->execute(['quantity' => $quantity, 'id' => $product['id']]);
                }
                $pdo->commit();
                respond(201, [
                    'order' => [
                        'id' => $number,
                        'accessToken' => $user ? null : $guestToken,
                        'subtotal' => $subtotal,
                        'delivery' => $delivery,
                        'total' => $subtotal + $delivery,
                        'paymentMethod' => $payment,
                        'paymentStatus' => 'Menunggu',
                        'status' => 'Menunggu',
                        'items' => array_map(static function (array $resolvedItem): array {
                            [$product, $quantity, $unitPrice] = $resolvedItem;
                            return [
                                'slug' => $product['slug'],
                                'name' => $product['name'],
                                'image' => $product['image_key'],
                                'price' => $unitPrice,
                                'quantity' => $quantity,
                            ];
                        }, $resolvedItems),
                    ],
                ]);
            } catch (Throwable $error) {
                if ($pdo->inTransaction()) {
                    $pdo->rollBack();
                }
                throw $error;
            }
        }
        if ($method === 'PATCH') {
            requireAdmin();
            $number = textValue($_GET, 'number', 30);
            $input = requestBody();
            $status = (string) ($input['status'] ?? '');
            $validStatuses = ['Menunggu', 'Diproses', 'Dikirim', 'Sampai', 'Selesai', 'Dibatalkan'];
            if (!in_array($status, $validStatuses, true)) {
                respond(422, ['error' => 'Status pesanan tidak valid.']);
            }
            $pdo->beginTransaction();
            $statement = $pdo->prepare('SELECT id, status, payment_status, payment_method FROM orders WHERE order_number = :number FOR UPDATE');
            $statement->execute(['number' => $number]);
            $order = $statement->fetch();
            if (!$order) {
                $pdo->rollBack();
                respond(404, ['error' => 'Pesanan tidak ditemukan.']);
            }
            $paymentStatus = $input['paymentStatus'] ?? $order['payment_status'];
            if ($order['payment_method'] !== 'cash-on-delivery' && snapKey(dirname($backendDb)) !== '') {
                if ($paymentStatus !== $order['payment_status'] ||
                    ($order['payment_status'] !== 'Dibayar' && !in_array($status, ['Menunggu','Dibatalkan'], true))) {
                    $pdo->rollBack();
                    respond(409, ['error' => 'Tunggu konfirmasi Midtrans dan muat ulang pesanan.']);
                }
                if ($status === 'Dibatalkan' && $order['status'] !== $status) {
                    $lock = $pdo->prepare('SELECT 1 FROM snap_payments WHERE order_id=?');
                    $lock->execute([$order['id']]);
                    if ($lock->fetchColumn()) {
                        $pdo->rollBack();
                        respond(409, ['error' => 'Batalkan transaksi melalui Midtrans terlebih dahulu.']);
                    }
                }
            }
            if (!in_array($paymentStatus, ['Menunggu','Dibayar','Gagal'], true)
                || ($order['payment_status'] === 'Dibayar' && $paymentStatus !== 'Dibayar')
                || ($status === 'Dibatalkan' && $paymentStatus !== $order['payment_status'])) {
                $pdo->rollBack();
                respond(422, ['error' => 'Perubahan pembayaran tidak valid.']);
            }
            if (($input['previousStatus'] ?? $order['status']) !== $order['status']) {
                $pdo->rollBack();
                respond(409, ['error' => 'Status sudah berubah. Muat ulang pesanan.']);
            }
            if (in_array($order['status'], ['Dibatalkan','Selesai'], true) && $status !== $order['status']) {
                $pdo->rollBack();
                respond(409, ['error' => 'Pesanan telah ditutup.']);
            }
            if ($status === 'Dibatalkan' && $order['status'] !== 'Dibatalkan') {
                $restoreStock = $pdo->prepare('UPDATE products p JOIN order_items oi ON oi.product_id = p.id SET p.stock = p.stock + oi.quantity WHERE oi.order_id = :order_id');
                $restoreStock->execute(['order_id' => $order['id']]);
            }
            $statement = $pdo->prepare("UPDATE orders SET status=?, paid_at=IF(?='Dibayar' AND payment_status<>'Dibayar',NOW(),paid_at), payment_status=? WHERE id=?");
            $statement->execute([$status, $paymentStatus, $paymentStatus, $order['id']]);
            $pdo->commit();
            respond(200, ['orders' => orderRows($pdo, null)]);
        }
        header('Allow: GET, POST, PATCH');
        respond(405, ['error' => 'Method not allowed.']);
    }

    if ($route === 'reviews') {
        if ($method === 'GET') {
            $slug = isset($_GET['product']) ? slugValue($_GET, 'product') : '';
            $statement = $pdo->prepare(
                'SELECT r.id, r.rating, r.comment, r.created_at, u.name AS customer
                 FROM reviews r JOIN users u ON u.id = r.user_id
                 JOIN products p ON p.id = r.product_id
                 WHERE p.slug = :slug ORDER BY r.created_at DESC',
            );
            $statement->execute(['slug' => $slug]);
            respond(200, ['reviews' => $statement->fetchAll()]);
        }
        requireMethod('POST');
        $user = requireUser();
        $input = requestBody();
        $orderNumber = textValue($input, 'orderNumber', 30);
        $productSlug = slugValue($input, 'product');
        $rating = filter_var($input['rating'] ?? null, FILTER_VALIDATE_INT);
        $comment = textValue($input, 'comment', 1000, false);
        if ($rating === false || $rating < 1 || $rating > 5) {
            respond(422, ['error' => 'Rating harus bernilai 1 sampai 5.']);
        }
        $statement = $pdo->prepare(
            "SELECT o.id, p.id AS product_id FROM orders o
             JOIN order_items oi ON oi.order_id = o.id
             JOIN products p ON p.id = oi.product_id
             WHERE o.order_number = :number AND o.user_id = :user AND o.status = 'Selesai' AND p.slug = :product",
        );
        $statement->execute(['number' => $orderNumber, 'user' => $user['id'], 'product' => $productSlug]);
        $purchased = $statement->fetch();
        if (!$purchased) {
            respond(403, ['error' => 'Ulasan hanya dapat diberikan untuk produk dalam pesanan selesai milik Anda.']);
        }
        try {
            $statement = $pdo->prepare('INSERT INTO reviews (user_id, order_id, product_id, rating, comment) VALUES (:user, :order, :product, :rating, :comment)');
            $statement->execute([
                'user' => $user['id'],
                'order' => $purchased['id'],
                'product' => $purchased['product_id'],
                'rating' => $rating,
                'comment' => $comment,
            ]);
        } catch (PDOException $error) {
            if ($error->getCode() === '23000') {
                respond(409, ['error' => 'Anda sudah memberi ulasan untuk produk ini.']);
            }
            throw $error;
        }
        respond(201, ['message' => 'Ulasan berhasil disimpan.']);
    }

    if ($route === 'membership/plan') {
        if ($method === 'GET') {
            $statement = $pdo->query('SELECT name, monthly_price AS monthlyPrice, discount_percent AS discountPercent, points_per_order AS pointsPerOrder, benefits FROM membership_plan WHERE id = 1');
            $plan = $statement->fetch();
            if ($plan) {
                $plan['monthlyPrice'] = (float) $plan['monthlyPrice'];
                $plan['discountPercent'] = (int) $plan['discountPercent'];
                $plan['pointsPerOrder'] = (int) $plan['pointsPerOrder'];
                $plan['benefits'] = json_decode($plan['benefits'], true);
            }
            respond(200, ['plan' => $plan]);
        }
        requireAdmin();
        requireMethod('PUT');
        $input = requestBody();
        $name = textValue($input, 'name', 80);
        $price = filter_var($input['monthlyPrice'] ?? null, FILTER_VALIDATE_FLOAT);
        $discount = filter_var($input['discountPercent'] ?? null, FILTER_VALIDATE_INT);
        $points = filter_var($input['pointsPerOrder'] ?? null, FILTER_VALIDATE_INT);
        $benefits = $input['benefits'] ?? null;
        if ($price === false || $price < 0 || $discount === false || $discount < 0 || $discount > 100 || $points === false || $points < 0 || !is_array($benefits) || count($benefits) === 0) {
            respond(422, ['error' => 'Detail paket membership tidak valid.']);
        }
        $statement = $pdo->prepare('UPDATE membership_plan SET name = :name, monthly_price = :price, discount_percent = :discount, points_per_order = :points, benefits = :benefits WHERE id = 1');
        $statement->execute(['name' => $name, 'price' => $price, 'discount' => $discount, 'points' => $points, 'benefits' => json_encode(array_values($benefits), JSON_UNESCAPED_UNICODE)]);
        respond(200, ['message' => 'Paket membership diperbarui.']);
    }

    if ($route === 'membership/members') {
        requireAdmin();
        if ($method === 'PATCH') {
            $memberId = filter_var($_GET['id'] ?? null, FILTER_VALIDATE_INT);
            $input = requestBody();
            $status = (string) ($input['status'] ?? '');
            if ($memberId === false || !in_array($status, ['Aktif', 'Nonaktif'], true)) {
                respond(422, ['error' => 'Status membership tidak valid.']);
            }
            if ($status === 'Aktif') {
                $ref = textValue($input, 'verifiedReference', 80);
                $statement = $pdo->prepare("UPDATE memberships SET status='Aktif', joined_at=CURRENT_DATE,
                    next_billing=DATE_ADD(CURRENT_DATE, INTERVAL 1 MONTH)
                    WHERE id=? AND status='Menunggu' AND payment_reference=?");
                $statement->execute([$memberId, $ref]);
            } else {
                $statement = $pdo->prepare("UPDATE memberships SET status='Nonaktif' WHERE id=? AND status=?");
                $statement->execute([$memberId, textValue($input, 'previous', 20)]);
            }
            if (!$statement->rowCount()) respond(409, ['error' => 'Data berubah. Muat ulang daftar anggota.']);
            respond(200, ['message' => 'Status membership diperbarui.']);
        }
        requireMethod('GET');
        $statement = $pdo->query(
            "SELECT m.id, u.name, u.email, m.payment_reference AS reference, m.requested_price AS amount, m.joined_at AS joinedAt, m.next_billing AS nextBilling,
                    IF(m.status='Aktif' AND m.next_billing <= CURRENT_DATE, 'Nonaktif', m.status) AS status,
                    COUNT(DISTINCT o.id) AS orders, COUNT(DISTINCT IF(o.status='Selesai' AND o.created_at >= m.joined_at,o.id,NULL)) * MAX(p.points_per_order) AS points
             FROM memberships m JOIN users u ON u.id = m.user_id
             LEFT JOIN orders o ON o.user_id = u.id AND o.status <> 'Dibatalkan'
             JOIN membership_plan p ON p.id=1
             GROUP BY m.id ORDER BY m.joined_at DESC",
        );
        respond(200, ['members' => $statement->fetchAll()]);
    }

    respond(404, ['error' => 'API route not found.']);
} catch (Throwable $error) {
    error_log((string) $error);
    respond(500, ['error' => 'Terjadi kesalahan server. Periksa konfigurasi database dan log Apache.']);
}
