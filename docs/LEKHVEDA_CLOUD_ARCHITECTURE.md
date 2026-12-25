# Lekhveda cloud architecture

## Deployment

- Frontend: React + Vite on Vercel.
- API: Vercel Node.js serverless functions.
- Persistence: private GitHub repository BharcodeLabs/lekhveda-data, accessed only server-side.
- No Supabase or external database is currently used.
- Current release classification: **restricted pilot; test data only**.

## Environment variables

- LEKHVEDA_DATA_TOKEN: fine-grained GitHub token scoped to the private data repository, Contents read/write.
- LEKHVEDA_SESSION_SECRET: long random signing secret (at least 32 characters).
- LEKHVEDA_OWNER_EMAIL: initial global Owner login.
- LEKHVEDA_OWNER_PASSWORD_HASH: PBKDF2-SHA256 password hash, never plaintext.
- LEKHVEDA_DATA_REPO: optional repository override; defaults to BharcodeLabs/lekhveda-data.

Never commit or disclose these values.

## Security model

1. Every cloud data API request requires a signed, unexpired HttpOnly session.
2. Tenant scope comes from the verified session, never a browser-supplied tenant ID.
3. Server-side role checks gate writes and team administration.
4. The GitHub token remains server-side.
5. Request bodies and JSON file sizes are bounded.
6. GitHub SHA writes use optimistic concurrency and return conflict errors.
7. Local desktop PINs and phone pairing are not the cloud authentication system.

## Implemented API surface

The API supports Owner authentication, session validation, logout, team provisioning/removal, cloud profile and metadata, selected CRUD collections, period-lock settings, invoice counter operations, trash/restore and backup export/import. Dynamic routes are consolidated to respect Vercel Hobby function limits.

## Explicit cloud gaps

Recurring invoice generation/scheduling, full edit-history writes, picture attachment storage, bulk price updates, hidden-company PINs, local app PIN/staff PINs, phone pairing, filesystem backups, local folder selection, desktop control-panel/updater and hardware integrations are not fully migrated. Some legacy screens can therefore show controls that have no equivalent cloud endpoint. The UI and user documentation must clearly distinguish local-only features from supported cloud workflows.

## Storage limitations

GitHub Contents API JSON files are versioned file storage, not a transactional database. Concurrent writes can race, each update creates a commit, API rate limits apply, and the implementation has an approximately 700 KB JSON size ceiling. Multi-collection imports are not atomic, image attachments are not included in all cloud backup paths, and tenant/user lookup performs repeated GitHub API requests. The current adapter is a prototype/small-workspace persistence layer, not a production accounting database.

## Health endpoint

GET /api/health checks required environment configuration and performs a read-only request against the configured private GitHub repository. It reports repository reachability but does not test writes, concurrency, tenant isolation, backup integrity or accounting calculations. It deliberately reports productionReady=false and accountingDataAllowed=false for the restricted pilot.

## Data-use policy for this release

Use synthetic/test data only. Do not store real customer, tax, bank, payroll or statutory accounting records. Do not accept paying customers or represent the current cloud deployment as production-ready accounting software. A production release requires a validated transactional storage design, full API parity, complete authorization and isolation tests, reliable backups/recovery, and independent review.
