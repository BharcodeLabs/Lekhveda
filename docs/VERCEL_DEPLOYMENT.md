# Lekhveda — Vercel deployment

## Current release status

**Restricted pilot — test data only.** A successful Vercel deployment and a healthy repository connection do not make the app safe for live accounting. Do not enter real customer, GST, bank, payroll or statutory records.

## Architecture

- Vite/React frontend deployed as a static Vercel site.
- Serverless API routes under /api.
- Private file persistence in BharcodeLabs/lekhveda-data.
- No Supabase or external database.

## 1. Connect the app

Import BharcodeLabs/lekhveda into Vercel. Use the main branch. The checked-in vercel.json sets npm run build and publishes dist.

## 2. Create a fine-grained GitHub token

Create a fine-grained personal access token for the Bharcode Labs account:
- Repository access: **Only select repositories** → lekhveda-data.
- Repository permissions: **Contents: Read and write**.
- Metadata: read-only (automatic).

Do not grant access to the public application repository or any unrelated repository. Do not paste the token into source code or chat.

## 3. Generate the Owner password hash

On a computer with Node.js 18+, run:
node scripts/make-owner-password-hash.mjs

Enter a strong password of at least 12 characters. Copy the single LEKHVEDA_OWNER_PASSWORD_HASH=... output line into Vercel's environment-variable settings. The plaintext password is not stored.

Generate a session secret locally:
node -e "console.log(require('node:crypto').randomBytes(48).toString('base64url'))"

## 4. Add Vercel environment variables

Add all variables for Production (and Preview only if you intend to test there):
- LEKHVEDA_DATA_REPO = BharcodeLabs/lekhveda-data
- LEKHVEDA_DATA_TOKEN = the fine-grained token
- LEKHVEDA_SESSION_SECRET = the random secret
- LEKHVEDA_OWNER_EMAIL = the initial global Owner email
- LEKHVEDA_OWNER_PASSWORD_HASH = the generated hash

Redeploy after saving the variables.

## 5. First login and team members

Sign in with the global Owner email and the password used to generate the hash. The Owner opens the separate Owner Control Centre. From a selected customer workspace, supported user-management endpoints are:
- GET /api/users — list team members (Owner/Admin).
- POST /api/users — create a member with JSON fields name, email, password and role. Roles: Admin, Staff, Viewer.
- DELETE /api/users?id=... — remove a member.

Admin can create Staff and Viewer; only Owner can create another Admin. Removing a user revokes their next protected API request.

## API endpoints currently implemented

- GET /api/health
- POST /api/auth/login, GET /api/auth/me, POST /api/auth/logout
- GET /api/businesses, POST /api/businesses (Owner tenant/rental actions)
- GET /api/users, POST /api/users, DELETE /api/users?id=...
- GET /api/data/:collection, PUT /api/data/:collection
- Basic authenticated CRUD compatibility for bills, clients, products, expenses, receipts, purchases, suppliers, purchase orders, debit notes, cash book, transfers, stock adjustments, bank statements, templates, recurring items, productions and profile.

## Important cloud limitations

The original DiceCodes frontend was built for a local Express server and local filesystem. The Vercel deployment has a cloud sign-in gate and a selected cloud-storage API layer, but the entire legacy API surface has not been migrated. Some screens and features still call endpoints that are not implemented, including parts of stock/manufacturing, backups, import/export, PDFs, trash, period locks, reports and local-device integrations.

GitHub file storage is versioned, not a transactional accounting database. Simultaneous writes can conflict; every save creates a commit; API limits and repository history growth apply. The health endpoint checks configuration and repository reachability only; it does not certify writes, concurrency, data isolation or backup recovery.

Use only synthetic/test data during this restricted pilot. Do not accept paying customers or advertise this cloud build as production-ready accounting software.
