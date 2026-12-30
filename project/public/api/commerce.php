<?php
declare(strict_types=1);

// Sample Bandung city tariffs in whole rupiah. Edit zones here only.
const FREE_DELIVERY = 150000;
function deliveryRates(): array
{
    $zones = [
        10000 => ['Andir','Astanaanyar','Bandung Wetan','Batununggal','Cicendo','Lengkong','Regol','Sumur Bandung'],
        15000 => ['Antapani','Arcamanik','Babakan Ciparay','Bandung Kidul','Bandung Kulon','Bojongloa Kaler','Bojongloa Kidul','Buahbatu','Cibeunying Kaler','Cibeunying Kidul','Coblong','Kiaracondong','Sukajadi','Sukasari'],
        20000 => ['Cibiru','Cidadap','Cinambo','Gedebage','Mandalajati','Panyileukan','Rancasari','Ujungberung'],
    ];
    $rates = [];
    foreach ($zones as $rate => $districts) {
        $rates += array_fill_keys($districts, $rate);
    }
    ksort($rates);
    return $rates;
}

function memberFor(PDO $pdo, ?array $user): ?array
{
    if (!$user || $user['role'] !== 'customer') return null;
    $statement = $pdo->prepare("SELECT CASE WHEN m.status = 'Aktif' AND m.next_billing <= CURRENT_DATE
        THEN 'Nonaktif' ELSE m.status END AS status, m.next_billing AS nextBilling,
        p.discount_percent AS discount, p.points_per_order * (SELECT COUNT(*) FROM orders o
        WHERE o.user_id=m.user_id AND o.status='Selesai' AND o.created_at >= m.joined_at) AS points
        FROM memberships m JOIN membership_plan p ON p.id=1 WHERE m.user_id=?");
    $statement->execute([$user['id']]);
    return $statement->fetch() ?: null;
}

function memberDiscount(?array $member): int
{
    return ($member['status'] ?? '') === 'Aktif' ? (int)$member['discount'] : 0;
}
