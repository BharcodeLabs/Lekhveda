# Lekhveda cloud migration — implementation contract

## Current upstream architecture
The imported DiceCodes application is a local-first React/Vite application backed by a large Express server. The server uses Node filesystem operations under a local `data/` directory, binds to localhost, and includes desktop/phone pairing and local operating-system integrations. Its own online-deployment guide explicitly says it is not safe or ready to host online without a proper server login and persistent storage.

## Target deployment
- Frontend: Vercel static build from this repository.
- API: Vercel Node.js serverless functions.
- Persistence: the separate private repository `BharcodeLabs/lekhveda-data`, accessed only from server-side functions.
- No Supabase and no external database.

## Required Vercel environment variables
- `LEKHVEDA_DATA_TOKEN`: fine-grained GitHub token limited to Contents read/write for the private data repository.
- `LEKHVEDA_SESSION_SECRET`: long random secret used to sign sessions.
- `LEKHVEDA_OWNER_EMAIL`: initial owner login.
- `LEKHVEDA_OWNER_PASSWORD_HASH`: password hash for the initial owner (never a plaintext password).

These values must be configured in Vercel Project Settings → Environment Variables. Never commit actual values.

## Multi-user security requirements
1. Authenticate every API request server-side.
2. Derive the tenant/company scope from the verified session; never trust a tenant ID sent by the browser.
3. Enforce role permissions server-side (Owner, Admin, Staff, Viewer).
4. Keep the GitHub token server-side only.
5. Validate request bodies and cap payload sizes.
6. Use GitHub blob SHA checks for optimistic concurrency and return a conflict response when a write races.
7. Record actor and timestamp for changes; avoid logging invoice/customer payloads.
8. Test cross-tenant reads/writes, role bypass, session expiry, token leakage, restore, and concurrent writes before production.

## Storage caveats
A private GitHub repository is versioned file storage, not a transactional database. Every write creates a commit, concurrent writes can conflict, API limits apply, and removed records can remain in Git history. This is suitable only for a small, low-volume deployment after testing; it is not equivalent to a production accounting database.

## Migration status
The frontend source has been imported and rebranded. The upstream Express filesystem server has **not** yet been replaced by a complete Vercel API. Do not enter real accounting data or treat the Vercel deployment as production-ready until the serverless API and authentication requirements above are implemented and verified.
