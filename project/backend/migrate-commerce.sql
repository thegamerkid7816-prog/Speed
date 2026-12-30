-- Run once on existing DAPO databases. Fresh installations use schema.sql.
ALTER TABLE memberships
  MODIFY status ENUM('Aktif','Nonaktif','Menunggu') NOT NULL DEFAULT 'Nonaktif',
  ADD COLUMN payment_reference VARCHAR(80) NULL UNIQUE,
  ADD COLUMN requested_price DECIMAL(12,2) NULL;
