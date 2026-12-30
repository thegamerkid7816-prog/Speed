CREATE DATABASE IF NOT EXISTS dapo_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;
USE dapo_db;

CREATE TABLE IF NOT EXISTS users (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(190) NOT NULL UNIQUE,
  phone VARCHAR(30) NOT NULL DEFAULT '',
  address VARCHAR(500) NOT NULL DEFAULT '',
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('customer', 'admin') NOT NULL DEFAULT 'customer',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS categories (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  slug VARCHAR(80) NOT NULL UNIQUE,
  name VARCHAR(80) NOT NULL UNIQUE,
  description VARCHAR(255) NOT NULL DEFAULT '',
  image_key VARCHAR(100) NOT NULL DEFAULT '',
  active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS product_images (
  image_key VARCHAR(100) PRIMARY KEY,
  mime VARCHAR(32) NOT NULL,
  content MEDIUMBLOB NOT NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS products (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  category_id BIGINT UNSIGNED NOT NULL,
  slug VARCHAR(100) NOT NULL UNIQUE,
  name VARCHAR(100) NOT NULL,
  description VARCHAR(500) NOT NULL DEFAULT '',
  price DECIMAL(12, 2) NOT NULL,
  ingredients TEXT NULL,
  tools TEXT NULL,
  steps TEXT NULL,
  stock INT UNSIGNED NOT NULL DEFAULT 0,
  image_key VARCHAR(100) NOT NULL DEFAULT '',
  active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_products_category FOREIGN KEY (category_id) REFERENCES categories(id)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  INDEX idx_products_category_active (category_id, active)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS orders (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  order_number VARCHAR(30) NOT NULL UNIQUE,
  user_id BIGINT UNSIGNED NULL,
  guest_token_hash CHAR(64) NULL,
  customer_name VARCHAR(100) NOT NULL,
  customer_email VARCHAR(190) NOT NULL,
  customer_phone VARCHAR(30) NOT NULL,
  address VARCHAR(500) NOT NULL,
  city VARCHAR(100) NOT NULL,
  postal_code VARCHAR(20) NOT NULL,
  delivery_note VARCHAR(500) NOT NULL DEFAULT '',
  payment_method ENUM('bank-transfer', 'e-wallet', 'cash-on-delivery') NOT NULL,
  payment_status ENUM('Menunggu', 'Dibayar', 'Gagal') NOT NULL DEFAULT 'Menunggu',
  paid_at DATETIME NULL,
  status ENUM('Menunggu', 'Diproses', 'Dikirim', 'Sampai', 'Selesai', 'Dibatalkan') NOT NULL DEFAULT 'Menunggu',
  subtotal DECIMAL(12, 2) NOT NULL,
  delivery_fee DECIMAL(12, 2) NOT NULL,
  total DECIMAL(12, 2) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_orders_user FOREIGN KEY (user_id) REFERENCES users(id)
    ON UPDATE CASCADE ON DELETE SET NULL,
  INDEX idx_orders_user_created (user_id, created_at),
  INDEX idx_orders_status_created (status, created_at)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS order_items (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  order_id BIGINT UNSIGNED NOT NULL,
  product_id BIGINT UNSIGNED NULL,
  product_name VARCHAR(100) NOT NULL,
  image_key VARCHAR(100) NOT NULL DEFAULT '',
  unit_price DECIMAL(12, 2) NOT NULL,
  quantity INT UNSIGNED NOT NULL,
  CONSTRAINT fk_order_items_order FOREIGN KEY (order_id) REFERENCES orders(id)
    ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_order_items_product FOREIGN KEY (product_id) REFERENCES products(id)
    ON UPDATE CASCADE ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS reviews (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT UNSIGNED NOT NULL,
  order_id BIGINT UNSIGNED NOT NULL,
  product_id BIGINT UNSIGNED NOT NULL,
  rating TINYINT UNSIGNED NOT NULL,
  comment VARCHAR(1000) NOT NULL DEFAULT '',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_reviews_user FOREIGN KEY (user_id) REFERENCES users(id)
    ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_reviews_order FOREIGN KEY (order_id) REFERENCES orders(id)
    ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_reviews_product FOREIGN KEY (product_id) REFERENCES products(id)
    ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT uq_review_order_product UNIQUE (user_id, order_id, product_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS membership_plan (
  id TINYINT UNSIGNED NOT NULL PRIMARY KEY,
  name VARCHAR(80) NOT NULL,
  monthly_price DECIMAL(12, 2) NOT NULL,
  discount_percent TINYINT UNSIGNED NOT NULL,
  points_per_order INT UNSIGNED NOT NULL,
  benefits JSON NOT NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS memberships (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT UNSIGNED NOT NULL UNIQUE,
  status ENUM('Aktif','Nonaktif','Menunggu') NOT NULL DEFAULT 'Nonaktif',
  payment_reference VARCHAR(80) NULL UNIQUE,
  requested_price DECIMAL(12,2) NULL,
  joined_at DATE NOT NULL,
  next_billing DATE NULL,
  CONSTRAINT fk_memberships_user FOREIGN KEY (user_id) REFERENCES users(id)
    ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE=InnoDB;

INSERT IGNORE INTO categories (slug, name, description, image_key, active) VALUES
  ('food-kit', 'Food Kit', 'Pilihan paket bahan dan resep siap dimasak.', 'food-kit', 1),
  ('menu-praktis', 'Menu Praktis', 'Masak kurang dari 15 menit untuk hari yang sibuk.', 'menu-praktis', 1),
  ('menu-sehat', 'Menu Sehat', 'Keseimbangan nutrisi dalam setiap suapan.', 'menu-sehat', 1),
  ('menu-keluarga', 'Menu Keluarga', 'Porsi yang cocok untuk dinikmati bersama.', 'menu-keluarga', 1),
  ('menu-mahasiswa', 'Menu Mahasiswa', 'Pilihan hemat, praktis, dan lezat.', 'menu-mahasiswa', 1);

INSERT IGNORE INTO products (category_id, slug, name, description, price, stock, image_key, active)
SELECT c.id, seed.slug, seed.name, seed.description, seed.price, seed.stock, seed.image_key, 1
FROM categories c
CROSS JOIN (
  SELECT 'rendang-dapo' slug, 'Rendang DAPO' name, 'Bumbu rendang khas, bahan segar pilihan' description, 135000 price, 24 stock, 'rendang-dapo' image_key
  UNION ALL SELECT 'salmon-poke-bowl', 'Salmon Poke Bowl', 'Salmon segar, alpukat, dan saus wijen', 60000, 18, 'salmon-poke-bowl'
  UNION ALL SELECT 'nasi-goreng-kampung', 'Nasi Goreng Kampung', 'Bumbu rumahan dengan bahan pilihan', 45000, 32, 'nasi-goreng-kampung'
  UNION ALL SELECT 'udang-telur-balado', 'Udang Telor Balado', 'Udang segar dengan sambal balado', 40000, 15, 'udang-telur-balado'
  UNION ALL SELECT 'ayam-taliwang-dapo', 'Ayam Taliwang DAPO', 'Bumbu khas Lombok yang kaya rasa', 90000, 21, 'ayam-taliwang-dapo'
  UNION ALL SELECT 'authentic-carbonara', 'Spaghetti Carbonara', 'Pasta creamy dengan parmesan pilihan', 50000, 12, 'authentic-carbonara'
  UNION ALL SELECT 'ayam-katsu-kari', 'Ayam Katsu Kari', 'Ayam renyah dengan kuah kari gurih', 45000, 27, 'ayam-katsu-kari'
  UNION ALL SELECT 'gado-gado-premium', 'Gado-Gado Premium', 'Sayuran segar dan saus kacang premium', 42000, 16, 'gado-gado-premium'
) AS seed
WHERE c.slug = 'food-kit';

INSERT IGNORE INTO membership_plan (id, name, monthly_price, discount_percent, points_per_order, benefits)
VALUES (1, 'Paket Eksklusif', 30000, 20, 10,
  JSON_ARRAY(
    'Diskon hingga 20% untuk semua food kit',
    'Mendapatkan 10 poin setiap transaksi',
    'Tukar poin dengan voucher menarik',
    'Layanan pelanggan prioritas'
  ));

CREATE TABLE IF NOT EXISTS snap_payments (
  order_id BIGINT UNSIGNED PRIMARY KEY,
  redirect_url VARCHAR(1024) NOT NULL,
  checked_at DATETIME NULL,
  FOREIGN KEY (order_id) REFERENCES orders(id)
) ENGINE=InnoDB;
UPDATE products p JOIN categories c ON c.id=p.category_id
LEFT JOIN categories target ON target.slug='menu-keluarga'
SET p.category_id=IF(c.slug='food-kit',COALESCE(target.id,c.id),c.id),
    p.ingredients=CONCAT_WS(CHAR(10),'Daging sapi','Santan','Bumbu rendang','Daun jeruk'), p.tools=CONCAT_WS(CHAR(10),'Wajan tebal','Spatula'),
    p.steps=CONCAT_WS(CHAR(10),'Tumis bumbu dan daun jeruk sampai harum.','Tambahkan daging, aduk hingga berubah warna.','Tuang santan dan masak dengan api kecil sambil diaduk hingga daging matang dan empuk.')
WHERE p.slug='rendang-dapo' AND p.steps IS NULL AND p.ingredients IS NULL AND p.tools IS NULL;
UPDATE products p JOIN categories c ON c.id=p.category_id
LEFT JOIN categories target ON target.slug='menu-keluarga'
SET p.category_id=IF(c.slug='food-kit',COALESCE(target.id,c.id),c.id),
    p.ingredients=CONCAT_WS(CHAR(10),'Ayam','Bumbu Taliwang','Jeruk limau'), p.tools=CONCAT_WS(CHAR(10),'Wajan','Panggangan','Penjepit'),
    p.steps=CONCAT_WS(CHAR(10),'Tumis bumbu Taliwang hingga harum.','Masukkan ayam dan sedikit air, masak sampai matang merata.','Panggang ayam hingga kecokelatan dan sajikan dengan limau.')
WHERE p.slug='ayam-taliwang-dapo' AND p.steps IS NULL AND p.ingredients IS NULL AND p.tools IS NULL;
UPDATE products p JOIN categories c ON c.id=p.category_id
LEFT JOIN categories target ON target.slug='menu-sehat'
SET p.category_id=IF(c.slug='food-kit',COALESCE(target.id,c.id),c.id),
    p.ingredients=CONCAT_WS(CHAR(10),'Salmon','Nasi','Mentimun','Saus wijen'), p.tools=CONCAT_WS(CHAR(10),'Wajan','Pisau','Mangkuk'),
    p.steps=CONCAT_WS(CHAR(10),'Potong mentimun dan tata di atas nasi.','Masak salmon di wajan hingga matang merata.','Tambahkan salmon dan siram dengan saus wijen.')
WHERE p.slug='salmon-poke-bowl' AND p.steps IS NULL AND p.ingredients IS NULL AND p.tools IS NULL;
UPDATE products p JOIN categories c ON c.id=p.category_id
LEFT JOIN categories target ON target.slug='menu-sehat'
SET p.category_id=IF(c.slug='food-kit',COALESCE(target.id,c.id),c.id),
    p.ingredients=CONCAT_WS(CHAR(10),'Sayur campur','Tahu','Bumbu kacang'), p.tools=CONCAT_WS(CHAR(10),'Panci','Saringan','Wajan'),
    p.steps=CONCAT_WS(CHAR(10),'Rebus sayuran lalu tiriskan.','Goreng tahu dan potong kecil.','Encerkan bumbu kacang dengan air hangat lalu campurkan dengan sayur dan tahu.')
WHERE p.slug='gado-gado-premium' AND p.steps IS NULL AND p.ingredients IS NULL AND p.tools IS NULL;
UPDATE products p JOIN categories c ON c.id=p.category_id
LEFT JOIN categories target ON target.slug='menu-praktis'
SET p.category_id=IF(c.slug='food-kit',COALESCE(target.id,c.id),c.id),
    p.ingredients=CONCAT_WS(CHAR(10),'Nasi','Telur','Bumbu nasi goreng','Daun bawang'), p.tools=CONCAT_WS(CHAR(10),'Wajan','Spatula'),
    p.steps=CONCAT_WS(CHAR(10),'Tumis bumbu lalu orak-arik telur hingga matang.','Masukkan nasi dan aduk hingga panas merata.','Tambahkan daun bawang sebelum disajikan.')
WHERE p.slug='nasi-goreng-kampung' AND p.steps IS NULL AND p.ingredients IS NULL AND p.tools IS NULL;
UPDATE products p JOIN categories c ON c.id=p.category_id
LEFT JOIN categories target ON target.slug='menu-praktis'
SET p.category_id=IF(c.slug='food-kit',COALESCE(target.id,c.id),c.id),
    p.ingredients=CONCAT_WS(CHAR(10),'Spaghetti','Daging asap','Saus carbonara','Parmesan'), p.tools=CONCAT_WS(CHAR(10),'Panci','Wajan','Penjepit'),
    p.steps=CONCAT_WS(CHAR(10),'Rebus pasta sesuai petunjuk kemasan. Sisihkan sedikit air rebusan.','Masak daging asap hingga matang, lalu tambahkan saus.','Aduk bersama pasta dan sedikit air rebusan. Taburi parmesan.')
WHERE p.slug='authentic-carbonara' AND p.steps IS NULL AND p.ingredients IS NULL AND p.tools IS NULL;
UPDATE products p JOIN categories c ON c.id=p.category_id
LEFT JOIN categories target ON target.slug='menu-mahasiswa'
SET p.category_id=IF(c.slug='food-kit',COALESCE(target.id,c.id),c.id),
    p.ingredients=CONCAT_WS(CHAR(10),'Ayam berbalut tepung','Saus kari','Nasi'), p.tools=CONCAT_WS(CHAR(10),'Wajan','Panci','Penjepit'),
    p.steps=CONCAT_WS(CHAR(10),'Goreng katsu hingga matang merata dan tiriskan.','Hangatkan saus kari sambil diaduk.','Iris katsu dan sajikan di atas nasi bersama saus.')
WHERE p.slug='ayam-katsu-kari' AND p.steps IS NULL AND p.ingredients IS NULL AND p.tools IS NULL;
UPDATE products p JOIN categories c ON c.id=p.category_id
LEFT JOIN categories target ON target.slug='menu-mahasiswa'
SET p.category_id=IF(c.slug='food-kit',COALESCE(target.id,c.id),c.id),
    p.ingredients=CONCAT_WS(CHAR(10),'Udang','Telur','Sambal balado'), p.tools=CONCAT_WS(CHAR(10),'Panci','Wajan','Spatula'),
    p.steps=CONCAT_WS(CHAR(10),'Rebus telur hingga matang lalu kupas.','Tumis sambal dan masukkan udang. Masak hingga daging udang buram dan matang.','Masukkan telur dan aduk sampai terbalut sambal.')
WHERE p.slug='udang-telur-balado' AND p.steps IS NULL AND p.ingredients IS NULL AND p.tools IS NULL;
