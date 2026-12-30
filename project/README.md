# DAPO application

The frontend is React + TypeScript, and the backend is a PHP JSON API backed by MySQL/MariaDB. The API uses PHP sessions, password hashing, prepared SQL statements, server-side checkout pricing, and stock checks.

## Updating the local store

A GitHub merge changes repository files. XAMPP serves its own PHP copies, while MariaDB stores data separately. Pull the merged code or check out the feature branch, then back up the local database and select `dapo_db` in phpMyAdmin.

| Existing database | Import in order |
| --- | --- |
| No tables yet | `backend/schema.sql` only |
| Before membership requests (no memberships.payment_reference) | `backend/migrate-commerce.sql`, then `backend/migrate-store.sql` |
| Membership requests installed, no orders.paid_at | `backend/migrate-store.sql` only |
| product_images and orders.paid_at present, status supports Sampai | No migration needed |

Run each migration once. The store migration adds a product image table, a payment timestamp, and the Sampai fulfillment stage. It keeps existing orders and products. Copy the updated files from `public/api` to `C:\xampp\htdocs\dapo\api`, preserve your local database configuration, and restart the frontend from this project folder.

### Store workflow

- In `/admin_product` choose Tambah Produk or edit an existing row. Use a catalog image or upload JPG, PNG or WebP up to 2 MB and 24 megapixels. The API stores uploaded image bytes in MariaDB. Keep the image table in backups. An old image remains available to historical orders.
- In `/admin_order` use Edit to change fulfillment and payment independently. Set Dibayar only after checking payment. Confirmation records the payment date and cannot be undone in this interface. Delivery progress does not imply payment.
- In `/admin_dashboard` the chart shows confirmed receipts including shipping, or counts orders by creation day. Cancelled orders are excluded. Previously paid orders missing a receipt date use their original order date. The chart refreshes every 20 seconds and on focus, using Bandung time. Run `node --test tests/sales.test.mjs` with Node 24 to test aggregation.
- In `/orders` choose Lacak Pesanan for the selected order. Updates refresh every 15 seconds and on focus. Guests can track the order held in their browser. Only signed-in customers can review their own completed purchases, once per product per order.

Delivery is limited to Kota Bandung. The 30 district assignments in `public/api/commerce.php` are sample rates of Rp10,000, Rp15,000 and Rp20,000. The server applies free shipping from Rp150,000 after discounts. The district is customer-selected. The postal check only validates a city-range format. Confirm the actual address before dispatch.

Membership payments happen outside the app. Give customers the approved payment instructions separately. In the Menunggu tab, compare the submitted reference, amount, account and date against the bank statement and previous payments before approving. Only an admin can activate one month of membership. Renewals require another request. The app has no automatic bank verification or recurring charge. Keep a separate payment ledger as a renewal replaces the last reference. Points reflect completed orders from the current membership start date.

## Run locally with XAMPP

Yes. Start **Apache** and **MySQL** in the XAMPP Control Panel whenever you use the app.

1. Create `C:\xampp\htdocs\dapo`.
2. Copy `project\backend` to `C:\xampp\htdocs\dapo\backend`.
3. Copy `project\public\api` to `C:\xampp\htdocs\dapo\api`.
4. Open `http://localhost/phpmyadmin`, choose **Import**, and import `project\backend\schema.sql`. It creates `dapo_db` and seeds the initial categories, products, and membership plan.
5. XAMPP's default MySQL connection (`root` with an empty password) works out of the box. If yours differs, copy `backend\config.example.php` to `backend\config.local.php` and edit the connection values.
6. From the `project` folder, run `npm run dev`. The Vite proxy sends `/api` requests to `http://localhost/dapo/api`.
7. Create the first administrator from PowerShell or Command Prompt:

   ```powershell
   C:\xampp\php\php.exe C:\xampp\htdocs\dapo\backend\create_admin.php admin@dapo.id "DAPO Administrator"
   ```

   Enter a password of at least 12 characters when prompted, then use those credentials at `/admin_login`.

The API is available at `http://localhost/dapo/api/index.php?route=health`. It should return `{"status":"ok"}` after the database has been imported.

## Production-style local build

Run `npm run build`, copy the contents of `project\dist` to `C:\xampp\htdocs\dapo`, then copy `project\public\api` and `project\backend` into that same `dapo` folder. Import the schema and create an administrator as above. Keep `backend\config.local.php` out of source control.

## API areas

- Customer registration, sign-in/out, profile, and password changes for authenticated users
- Admin-only authentication and category/product CRUD
- Product catalog, inventory validation, and order creation with server-calculated totals
- Customer/guest order lookup and admin order-status updates
- Reviews for completed orders and membership-plan/member administration

Online card, bank-transfer, or e-wallet payments are **not** processed yet: no payment-gateway credentials or provider are configured. Those orders are saved with payment status `Menunggu`; cash-on-delivery orders are recorded but are not marked paid automatically. Courier tracking numbers and password-reset email delivery also require external integrations. Do not mark an order paid until payment has been independently confirmed.
