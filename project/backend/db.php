<?php
declare(strict_types=1);

function database(): PDO
{
    static $connection = null;
    if ($connection instanceof PDO) {
        return $connection;
    }

    $localConfig = __DIR__ . '/config.local.php';
    $config = file_exists($localConfig) ? require $localConfig : require __DIR__ . '/config.example.php';
    $host = $config['db_host'] ?? '127.0.0.1';
    $name = $config['db_name'] ?? 'dapo_db';
    $user = $config['db_user'] ?? 'root';
    $password = $config['db_password'] ?? '';
    $connection = new PDO(
        "mysql:host={$host};dbname={$name};charset=utf8mb4",
        $user,
        $password,
        [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES => false,
        ],
    );
    return $connection;
}
