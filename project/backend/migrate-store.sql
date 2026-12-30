-- Run once in the existing DAPO database after migrate-commerce.sql.
CREATE TABLE IF NOT EXISTS product_images (
  image_key VARCHAR(100) PRIMARY KEY,
  mime VARCHAR(32) NOT NULL,
  content MEDIUMBLOB NOT NULL
) ENGINE=InnoDB;

ALTER TABLE orders
  MODIFY status ENUM('Menunggu', 'Diproses', 'Dikirim', 'Sampai', 'Selesai', 'Dibatalkan') NOT NULL DEFAULT 'Menunggu',
  ADD COLUMN paid_at DATETIME NULL AFTER payment_status;
