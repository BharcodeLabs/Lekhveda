# Lekhveda — Vercel deployment

## Architecture
- Vite/React frontend deployed as a static Vercel site.
- Serverless API routes under `/api`.
- Private file persistence in `BharcodeLabs/lekhveda-data`.
- No Supabase or external database.

## 1. Connect the app
Import `BharcodeLabs/lekhveda` into Vercel. Use the `main` branch. The checked-in `vercel.json` sets `npm run build` and publishes `dist`.

## 2. Create a fine-grained GitHub token
Create a fine-grained personal access token for the Bharcode Labs account:
- Repository access: **Only select repositories** → `lekhveda-data`.
- Repository permissions: **Contents: Read and write**.
- Metadata: read-only (automatic).
Do not grant access to the public application repository or any unrelated repository. Do not paste the token into source code or chat.

## 3. Generate the Owner password hash
On a computer with Node.js 18+, run:
```bash
node scripts/make-owner-password-hash.mjs
```
Enter a strong password of at least 12 characters. Copy the single `LEKHVEDA_OWNER_PASSWORD_HASH=...` output line into Vercel's environment-variable settings. The plaintext password is not stored.

Generate a session secret locally:
```bash
node -e "console.log(require('node:crypto').randomBytes(48).toString('base64url'))"
```

## 4. Add Vercel environment variables
Add all variables for Production (and Preview only if you intend to test there):
- `LEKHVEDA_DATA_REPO` = `BharcodeLabs/lekhveda-data`
- `LEKHVEDA_DATA_TOKEN` = the fine-grained token
- `LEKHVEDA_SESSION_SECRET` = the random secret
- `LEKHVEDA_OWNER_EMAIL` = the initial Owner email
- `LEKHVEDA_OWNER_PASSWORD_HASH` = the generated hash

Redeploy after saving the variables.

## 5. First login and team members
Sign in with the Owner email and the password used to generate the hash. From the authenticated application, user-management endpoints are:
- `GET /api/users` — list team members (Owner/Admin).
- `POST /api/users` — create a member with JSON `{ "name", "email", "password", "role" }`. Roles: Admin, Staff, Viewer.
Admin can create Staff and Viewer; only Owner can create another Admin.

## API endpoints currently implemented
- `GET /api/health`
- `POST /api/auth/login`, `GET /api/auth/me`, `POST /api/auth/logout`
- `GET /api/users`, `POST /api/users`
- `GET /api/data/:collection`, `PUT /api/data/:collection`
- Basic authenticated CRUD compatibility for bills, clients, products, expenses, receipts, purchases, suppliers, purchase orders, debit notes, cash book, transfers, stock adjustments, bank statements, templates, recurring items, productions, and profile.

## Important limitations — do not use for live books yet
The original DiceCodes frontend was built for a local Express server and local filesystem. This repository now has a Vercel static build, a cloud sign-in gate, and a first cloud-storage API layer, but **the entire legacy API surface has not been migrated**. Some screens and features still call endpoints that are not yet implemented, including parts of stock/manufacturing, backups, import/export, PDFs, trash, period locks, reports, and local-device integrations.

GitHub file storage is versioned, not a transactional accounting database. Simultaneous writes can conflict; every save creates a commit; API limits and repository history growth apply. Do not enter real customer, GST, bank, or accounting data until the remaining routes, data integrity, concurrent edits, access-control tests, and backup/restore process are verified. Use only test data during this migration.
