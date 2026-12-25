# Lekhveda

**GST billing and business management — Bharcode Labs**

Lekhveda is a business management workspace maintained by Bharcode Labs. It brings GST invoicing, accounting workflows, inventory, purchases, expenses, reporting and team access together in one desktop-style interface.

## Current release status

**Restricted cloud pilot — test data only. Not approved for live accounting or paid customer use.**

The frontend, cloud authentication layer, tenant management and selected cloud data APIs are deployed on Vercel. The current storage adapter uses private GitHub JSON files. This is suitable only for controlled demonstrations and low-volume testing; it is not a transactional database.

- [x] React/Vite application and Lekhveda branding.
- [x] Vercel static frontend and serverless API deployment.
- [x] Signed HTTP-only session authentication and PBKDF2 password hashes.
- [x] Private GitHub repository storage adapter with optimistic SHA conflict detection.
- [x] Platform Owner tenant provisioning, rental status, manual payment verification, suspend, archive and restore controls.
- [x] Automated API syntax, regression, lint and frontend build checks in GitHub Actions.
- [ ] Full migration of every legacy desktop/Express feature to cloud APIs.
- [ ] Complete role/permission coverage and end-to-end tenant-isolation verification.
- [ ] Atomic backup/restore, concurrency and recovery validation.
- [ ] Independent security review and production accounting validation.

## Architecture

| Layer | Technology |
|---|---|
| Frontend | React + Vite |
| Hosting | Vercel |
| API | Vercel Node.js serverless functions |
| Private persistence | BharcodeLabs/lekhveda-data via GitHub Contents API |
| Authentication | Signed HTTP-only session cookie |
| Password hashing | PBKDF2-SHA256 |
| Database | None |

The GitHub data repository must remain private. Its access token is a server-side Vercel environment variable and must never be exposed to browser code.

## Workspace capabilities

The inherited application includes GST invoices, quotations, credit notes, delivery challans, CGST/SGST/IGST calculations, clients, products, purchases, inventory, expenses, receipts, recurring billing, GST return exports and reports. The cloud deployment does not yet provide complete parity for every desktop feature. Use only the workflows explicitly verified in the current cloud build and test data.

## Owner Control Centre

The global Platform Owner can create customer tenants, assign rental terms, record manually verified payments, suspend rentals, archive/restore tenants, search/filter tenant records and open a customer workspace. Business Admins manage their own workspace team within the supported role limits.

Manual payment verification is an administrative record only. It does not connect to a bank, UPI provider or payment gateway and does not independently confirm that money was received.

## Deployment

Follow docs/VERCEL_DEPLOYMENT.md and review docs/LEKHVEDA_CLOUD_ARCHITECTURE.md.

Required Vercel environment variables:
- LEKHVEDA_DATA_REPO
- LEKHVEDA_DATA_TOKEN
- LEKHVEDA_SESSION_SECRET
- LEKHVEDA_OWNER_EMAIL
- LEKHVEDA_OWNER_PASSWORD_HASH

Generate the Owner password hash locally with:
node scripts/make-owner-password-hash.mjs

The GET /api/health endpoint verifies basic configuration and private-repository reachability. It deliberately reports productionReady=false and accountingDataAllowed=false while the restricted-pilot limitations remain.

## Storage and accounting warning

A private GitHub repository is versioned file storage, **not** a transactional database. Simultaneous writes may conflict, API limits apply, and deleted information may remain in Git history. Some backup/import operations are not atomic and some cloud features are not fully migrated. Do not store live customer, GST, bank, payroll or statutory accounting data. Do not sell or rent the current cloud build as production-ready accounting software.

## Upstream attribution and licence

The original application is the DiceCodes Free GST Billing Software project by DiceCodes. Its MIT licence and copyright notice are retained in LICENSE. This repository's adaptation and cloud migration are maintained by Bharcode Labs.

- Upstream: https://github.com/IamRamgarhia/Free-GST-Billing-Software
- Upstream documentation: https://dicecodes.com/free-gst-software-documentation/
- Support: Bharcodelabs@outlook.in

Lekhveda is an independent adaptation and is not an official DiceCodes product.
