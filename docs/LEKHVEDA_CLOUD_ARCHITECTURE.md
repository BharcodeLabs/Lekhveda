# Lekhveda cloud architecture

## Deployment

- Frontend: React + Vite on Vercel.
- API: Vercel Node.js serverless functions.
- Persistence: private GitHub repository `BharcodeLabs/lekhveda-data`, accessed only server-side.
- No Supabase or external database is currently used.

## Environment variables

- `LEKHVEDA_DATA_TOKEN`: fine-grained GitHub token scoped to the private data repository, Contents read/write.
- `LEKHVEDA_SESSION_SECRET`: long random signing secret.
- `LEKHVEDA_OWNER_EMAIL`: initial owner login.
- `LEKHVEDA_OWNER_PASSWORD_HASH`: PBKDF2-SHA256 password hash, never plaintext.
- `LEKHVEDA_DATA_REPO`: optional repository override.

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

The API supports owner authentication, session validation, logout, team provisioning, cloud profile and metadata, CRUD collections, period-lock settings, invoice counter operations, trash/restore, and backup export/import. Dynamic routes are consolidated to respect Vercel Hobby function limits.

## Explicit cloud gaps

Recurring invoice generation/scheduling, full edit-history writes, picture attachment storage, bulk price updates, hidden-company PINs, local app PIN/staff PINs, phone pairing, filesystem backups, local folder selection, desktop control-panel/updater, and hardware integrations are not fully migrated. The frontend must not imply these are operational in cloud mode.

## Storage limitations

GitHub Contents API JSON files are versioned file storage, not a transactional database. Concurrent writes can race, each update creates a commit, API rate limits apply, and the implementation currently has an approximately 700 KB JSON size ceiling. It is a prototype/small-workspace persistence adapter, not a production accounting database.

Do not use real customer, tax, bank, payroll, or statutory accounting data until end-to-end security, isolation, concurrency, recovery, and financial calculation tests are complete and the storage design is validated for the expected workload.
