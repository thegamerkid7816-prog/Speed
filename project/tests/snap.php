<?php
declare(strict_types=1);
if (PHP_SAPI !== 'cli') exit;
require __DIR__ . '/../backend/db.php';
require __DIR__ . '/../public/api/snap.php';

function expectStatus(bool $ok): void
{
    if (!$ok) throw new RuntimeException('Unexpected Snap status or stock');
}

// Temporary tables shadow the application tables only on this connection.
$db = database();
$db->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
$db->exec("CREATE TEMPORARY TABLE orders (id INT PRIMARY KEY, order_number VARCHAR(12), total INT,
    payment_method VARCHAR(30), payment_status VARCHAR(30), status VARCHAR(30), paid_at DATETIME) ENGINE=InnoDB");
$db->exec('CREATE TEMPORARY TABLE snap_payments (order_id INT, checked_at DATETIME) ENGINE=InnoDB');
$db->exec('CREATE TEMPORARY TABLE products (id INT, stock INT) ENGINE=InnoDB');
$db->exec('CREATE TEMPORARY TABLE order_items (order_id INT, product_id INT, quantity INT) ENGINE=InnoDB');
$db->exec('INSERT INTO products VALUES (1,10)');
foreach (['settlement','expire','capture','failure','cancel'] as $id => $state) {
    $db->exec("INSERT INTO orders VALUES ($id,'TEST$id',50000,'bank-transfer','Menunggu','Menunggu',NULL)");
    $db->exec("INSERT INTO snap_payments VALUES ($id,NULL)");
    $db->exec("INSERT INTO order_items VALUES ($id,1,2)");
    $number = "TEST$id";
    $result = ['order_id'=>$number,'currency'=>'IDR','gross_amount'=>'50000.00','transaction_status'=>$state,'fraud_status'=>'accept'];
    foreach (['gross_amount'=>1,'currency'=>'USD','order_id'=>'OTHER'] as $key=>$value) {
        try {
            snapApply($db,$number,[$key=>$value]+$result);
            throw new LogicException('Accepted mismatched payment');
        } catch (RuntimeException $e) {
            expectStatus($e->getMessage()==='Unexpected Midtrans payment details');
        }
    }
    $stock = fn() => (int)$db->query('SELECT stock FROM products')->fetchColumn();
    $before = $stock();
    $paid = in_array($state,['settlement','capture'],true);
    if ($paid) expectStatus(snapApply($db,$number,['fraud_status'=>'challenge']+$result)==='Menunggu');
    for ($repeat=0; $repeat<2; $repeat++) {
        expectStatus(snapApply($db,$number,$result)===($paid?'Dibayar':'Gagal'));
        expectStatus($stock()===$before+($paid?0:2));
    }
    echo "$state passed\n";
}
