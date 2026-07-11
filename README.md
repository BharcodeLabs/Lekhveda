# Lekhveda — Master Admin Console

This is a Next.js rewrite of the Master Administration Panel described in the
Lekhveda PRD: secure admin login, tenant (business) management, and the
client CRM view. It's built to deploy cleanly on Vercel with a Postgres
database (the original PHP/MySQL code couldn't run on Vercel — see the note
at the bottom).

## What's inside

- **Next.js 14** (App Router) + TypeScript + Tailwind, styled with the
  Liquid Obsidian / glassmorphism palette from the PRD.
- **Postgres via Prisma** — tables for `SystemAdmin`, `Business` (tenant),
  and `Customer`, with `Customer` always scoped to a `businessId`.
- **Auth**: bcrypt-hashed passwords, signed JWT sessions in an httpOnly
  cookie. No hardcoded passwords, no bypass — every login is checked
  against the real hash.

## 1. Create a free database (Neon)

1. Go to https://neon.tech and sign up (free tier is enough to start).
2. Create a new project. Copy the **connection string** it gives you —
   it looks like `postgresql://user:password@ep-xxxx.neon.tech/dbname?sslmode=require`.

## 2. Run it locally first

```bash
npm install
cp .env.example .env
```

Open `.env` and fill in:
- `DATABASE_URL` → the Neon connection string from step 1
- `JWT_SECRET` → any long random string (run `openssl rand -base64 32`)
- `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` → the login you want for your first admin

Then create the tables and your first admin account:

```bash
npm run db:push
npm run db:seed
```

Start the app:

```bash
npm run dev
```

Visit http://localhost:3000 — it'll redirect you to `/login`. Sign in with
the email/password you put in `.env`.

## 3. Deploy to Vercel

1. Push this folder to a GitHub repo.
2. Go to https://vercel.com → **Add New Project** → import that repo.
3. Before the first deploy, open **Settings → Environment Variables** and add:
   - `DATABASE_URL` (same Neon string)
   - `JWT_SECRET` (same random string, or generate a new one)
4. Deploy. Vercel runs `prisma generate && next build` automatically
   (that's the `build` script in `package.json`).
5. **One-time only**: run the seed command against your production database
   so you have an admin account to log in with. Easiest way — from your
   local machine with the *production* `DATABASE_URL` temporarily set:
   ```bash
   DATABASE_URL="your-neon-url" SEED_ADMIN_EMAIL="you@example.com" SEED_ADMIN_PASSWORD="a-strong-password" npm run db:seed
   ```
6. Visit your Vercel URL → `/login` and sign in.

## How it works, in plain terms

- **`prisma/schema.prisma`** defines your three tables. `Business` is a
  tenant; every `Customer` row points at exactly one `Business` via
  `businessId` — that foreign key *is* the data-segregation boundary the
  PRD asks for. No customer row can exist without a valid business.
- **`src/lib/jwt.ts`** signs and checks the login token. It has no
  dependency on request cookies, so it's safe to run in `middleware.ts`
  (which executes on every request, at the edge, before a page loads).
- **`src/middleware.ts`** is the gatekeeper: no valid session → bounced to
  `/login`. Valid session on `/login` → bounced to `/dashboard`.
- **`src/lib/auth.ts`** is the Node-side version used inside pages and API
  routes — it actually reads/writes the session cookie.
- **API routes** (`src/app/api/.../route.ts`) are where all database writes
  happen. Every one re-checks `getSession()` before touching the database,
  so the UI can never be the only thing protecting your data.
- **Pages under `src/app/dashboard/`** are React components. The Businesses
  and Customers pages fetch from those API routes and re-render — that's
  the whole loop: click button → API route → Postgres → JSON back → UI updates.

## What this covers vs. the full PRD

This build delivers the **Master Administration Panel** — the part your
uploaded PHP files actually implemented (login, businesses, customers).
The PRD's deeper pillars — automated ledger/journaling, bank reconciliation,
P&L/balance sheet/cash-flow dashboards, GST tax engine, white-label tenant
portals — are large features each, not yet built. This foundation (auth,
multi-tenant schema, Vercel-ready deploy pipeline) is the right base to add
them to one at a time. Tell me which one you want next and I'll build it
into this same project.

## Security notes (important)

- The original `db.php` had a live database password committed in plain
  text, and `login.php` had a hardcoded password bypass (`admin123`).
  Neither exists anywhere in this codebase — rotate that old InfinityFree
  password regardless, since it was exposed.
- Never commit your real `.env` file (it's already in `.gitignore`).
- Set `DATABASE_URL` and `JWT_SECRET` only through Vercel's Environment
  Variables UI, never in code.
