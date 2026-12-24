# Lekhveda cloud migration status

Lekhveda is based on DiceCodes Free GST Billing Software (MIT License).
The upstream LICENSE and copyright notices are retained.

## Cloud deployment

- Frontend: React + Vite, deployed on Vercel.
- API: Vercel Node.js serverless functions.
- Authentication: signed HttpOnly session cookie; PBKDF2-SHA256 owner password verification.
- Data: private GitHub repository `BharcodeLabs/lekhveda-data`, accessed only by server functions.
- Tenant scope is derived from the authenticated session.
- Roles: Owner, Admin, Staff, Viewer.
- Required environment variables: `LEKHVEDA_DATA_REPO` (optional), `LEKHVEDA_DATA_TOKEN`, `LEKHVEDA_SESSION_SECRET`, `LEKHVEDA_OWNER_EMAIL`, `LEKHVEDA_OWNER_PASSWORD_HASH`.

## Migrated cloud capabilities

- Owner login, session validation, logout, team-member listing and provisioning.
- Cloud profile and shared metadata storage.
- Collection read/write for bills, clients, products, expenses, receipts, purchases, suppliers, purchase orders, debit notes, cash book, transfers, stock adjustments, bank statements, templates, recurring templates, productions, staff, attendance, job work, client material, and profiles.
- Record deletion, invoice trash/restore, export/import, invoice numbering metadata, and accounting-period lock.
- Vercel-compatible dynamic API routing, kept within the Hobby serverless-function count.

## Not yet equivalent to the desktop server

- Recurring invoice generation and automatic recurring schedules.
- Full edit-history/audit event parity.
- Hidden-company PINs and local application PIN/staff-login subsystem.
- Desktop/phone pairing, operating-system control panel, local folder selection, local backup scheduling, and saved-PDF folder actions.
- Picture attachment storage/serving and bulk image compaction.
- Bulk product-price import.
- Desktop updater, local printer/device integrations, and other filesystem-dependent workflows.

These features must remain disabled or clearly labelled unavailable in the cloud UI. Do not replace them with fake success responses.

## Storage constraints and safety

The private GitHub repository is versioned JSON file storage, not a transactional database. Writes can conflict, each write creates a commit, API limits apply, and the current implementation caps individual JSON payloads/collections around 700 KB. Concurrent multi-user accounting workloads are not suitable for this backend.

Do not enter real customer, GST, banking, payroll, or statutory accounting data until the remaining migration is complete, concurrency and isolation tests pass, and the storage architecture is upgraded or independently validated for the intended workload.

## Release verification

A Vercel READY state proves deployment completion only. It does not prove authenticated end-to-end accounting correctness. Release checks must cover login/session expiry, role authorization, CRUD, invoice duplicate protection, stock effects, period locks, import/export, cross-tenant isolation, concurrent writes, and backup recovery.
