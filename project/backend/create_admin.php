<?php
declare(strict_types=1);

if (PHP_SAPI !== 'cli') {
    http_response_code(404);
    exit;
}

$configPath = __DIR__ . '/config.local.php';
$config = file_exists($configPath) ? require $configPath : require __DIR__ . '/config.example.php';
$host = $config['db_host'] ?? '127.0.0.1';
$database = $config['db_name'] ?? 'dapo_db';
$user = $config['db_user'] ?? 'root';
$password = $config['db_password'] ?? '';
$email = strtolower(trim($argv[1] ?? ''));
$name = trim($argv[2] ?? 'DAPO Administrator');

if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    fwrite(STDERR, "Usage: php create_admin.php admin@example.com [Admin Name]\n");
    exit(1);
}

fwrite(STDOUT, "Password (minimum 12 characters): ");
$passwordInput = trim((string) fgets(STDIN));
if (strlen($passwordInput) < 12) {
    fwrite(STDERR, "Admin passwords must contain at least 12 characters.\n");
    exit(1);
}

try {
    $pdo = new PDO(
        "mysql:host={$host};dbname={$database};charset=utf8mb4",
        $user,
        $password,
        [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION],
    );
    $statement = $pdo->prepare(
        "INSERT INTO users (name, email, password_hash, role) VALUES (:name, :email, :password, 'admin')
         ON DUPLICATE KEY UPDATE name = VALUES(name), password_hash = VALUES(password_hash), role = 'admin'",
    );
    $statement->execute([
        'name' => $name,
        'email' => $email,
        'password' => password_hash($passwordInput, PASSWORD_DEFAULT),
    ]);
    fwrite(STDOUT, "Admin account ready for {$email}.\n");
} catch (Throwable $error) {
    fwrite(STDERR, "Could not create the admin. Check your database configuration and import schema.sql first.\n");
    exit(1);
}
