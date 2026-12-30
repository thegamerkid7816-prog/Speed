# DAPO application

The frontend is React + TypeScript, and the backend is a PHP JSON API backed by MySQL/MariaDB. The API uses PHP sessions, password hashing, prepared SQL statements, server-side checkout pricing, and stock checks.

## Commerce upgrade for an existing XAMPP installation

1. Back up the existing database. In phpMyAdmin select the DAPO database and import `backend/migrate-commerce.sql` once. New databases only need `backend/schema.sql`.
2. Copy both `public/api/index.php` and `public/api/commerce.php` to the existing DAPO API directory. Keep the local database credentials unchanged. Deploy the matching frontend at the same time.
3. Test `/cart`, `/checkout`, `/orders`, `/membership`, `/admin_order`, and `/admin_membership`. Admin screens require the admin sign-in.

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
