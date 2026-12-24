# Lekhveda

**GST billing and business management — Bharcode Labs**

Lekhveda is a business management workspace maintained by Bharcode Labs. It brings GST invoicing, accounting workflows, inventory, purchases, expenses, reporting and team access together in one desktop-style interface.

## Project status

**Migration in progress — do not use for live accounting records.**

- [x] DiceCodes React/Vite application imported.
- [x] Lekhveda branding and MIT licence attribution retained.
- [x] Vercel static frontend configuration.
- [x] Initial serverless authentication and role-based access layer.
- [x] Private GitHub repository storage adapter.
- [x] Basic billing-record CRUD compatibility routes.
- [ ] Complete migration of every legacy Express endpoint.
- [ ] Full role/permission mapping for every screen and action.
- [ ] End-to-end multi-user, tenant-isolation, backup and restore tests.
- [ ] Production deployment verification.

## Target architecture

| Layer | Technology |
|---|---|
| Frontend | React + Vite |
| Hosting | Vercel |
| API | Vercel Node.js serverless functions |
| Private persistence | BharcodeLabs/lekhveda-data via GitHub Contents API |
| Authentication | Signed HTTP-only session cookie |
| Password hashing | PBKDF2-SHA256 |
| Database | None |
| Supabase | Not used |

The GitHub data repository must remain private. Its access token is a server-side Vercel environment variable and must never be exposed to browser code.

## Lekhveda workspace capabilities

Lekhveda includes GST invoices, quotations, credit notes, delivery challans, CGST/SGST/IGST calculations, clients, products, purchases, inventory, expenses, receipts, recurring billing, GST return exports and reports. Some desktop-first capabilities still need cloud equivalents and verification.

## Deployment

Follow [Vercel deployment instructions](docs/VERCEL_DEPLOYMENT.md) and review the [cloud architecture and limitations](docs/LEKHVEDA_CLOUD_ARCHITECTURE.md).

Required Vercel environment variables:
- LEKHVEDA_DATA_REPO
- LEKHVEDA_DATA_TOKEN
- LEKHVEDA_SESSION_SECRET
- LEKHVEDA_OWNER_EMAIL
- LEKHVEDA_OWNER_PASSWORD_HASH

Generate the owner password hash locally with:
`node scripts/make-owner-password-hash.mjs`

## Storage and accounting warning

A private GitHub repository is versioned file storage, **not** a transactional database. Simultaneous writes may conflict, API limits apply, and deleted information may remain in Git history. The current adapter is intended for development and low-volume testing only. Do not store live customer, GST, bank, or accounting data until the remaining API migration, authorization, concurrency, backup and restore tests are complete.

## Upstream attribution and licence

The original application is the DiceCodes Free GST Billing Software project by DiceCodes. Its MIT licence and copyright notice are retained in LICENSE. This repository's adaptation and cloud migration are maintained by Bharcode Labs.

- Upstream: https://github.com/IamRamgarhia/Free-GST-Billing-Software
- Upstream documentation: https://dicecodes.com/free-gst-software-documentation/
- Support: Bharcodelabs@outlook.in

Lekhveda is an independent adaptation and is not an official DiceCodes product.
