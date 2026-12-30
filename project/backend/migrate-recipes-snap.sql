-- Existing databases after migrate-store.sql. Run once.
ALTER TABLE products ADD ingredients TEXT NULL, ADD tools TEXT NULL, ADD steps TEXT NULL;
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
