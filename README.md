# Lekhveda — Admin Console + Client Portal

Two separate logged-in areas, sharing one database:

- **Admin console** (`/login`, `/dashboard/...`) — you, the super admin.
  Approves/suspends tenants, manages manual billing, sees everything.
- **Client portal** (`/register`, `/portal/...`) — business owners and
  their employees. Each business only ever sees its own data.

These use **two different cookies and two different JWT secrets derived
from the same base secret** — an admin session can never be replayed as
a portal session or vice versa.

## What's in the client portal

- **`/register`** — public signup. Creates a business (status: `pending`)
  and its owner account, then logs the owner in immediately — they land
  on an "Awaiting Approval" screen until you approve them.
- **`/portal/login`** — sign-in for owners and employees.
- **Owner** can: manage employees, view parties/ledger, view/create
  orders, view billing.
- **Field employee**: add parties, create and fulfill orders.
- **Store employee**: gets the **POS** (`/portal/pos`) — a big numeric
  keypad, pick a customer or "walk-in", one tap completes the sale as a
  fulfilled order. This page is installable as a home-screen app (there's
  a manifest + service worker wired up) — open it in Chrome on the
  employee's phone and use "Add to Home Screen".
- There's no email invite system yet — when you (as owner) add an
  employee, you set their password directly and tell them what it is.

## Admin console additions

- **Tenant Shards → Manage** (per tenant): set status to
  Pending/Trial/Active/Suspended (this is literally how you approve a
  new registration — set it to Trial or Active), see their employee
  roster, and raise/mark-paid manual charges.

## Database migration (run in order, once each)

You already ran the earlier scripts. Now also run, in this order, in
Supabase's SQL Editor:

1. `supabase-migration-v2.sql` (if you haven't already)
2. `supabase-migration-v3.sql` — adds the "pending" tenant status,
   employee logins, and manual billing.

(`supabase-setup.sql` is only for a brand-new, empty database — skip it
if you already have data.)

## Trying the full flow

1. Visit `/register` on your phone, sign up a test business.
2. You'll land on "Awaiting Approval".
3. Log into `/login` (your admin account) → **Tenant Shards** → **Manage**
   on that new tenant → set status to **Active** → Save.
4. Go back to the portal (or log the owner back in) — the dashboard now
   loads normally.
5. As the owner, go to **Team** → add an employee as **Store Employee (POS)**.
6. Log out, log back in as that employee (or open in a private tab) →
   you'll land straight on the POS.
7. Try a quick sale — enter an amount, tap Complete Sale.
8. Back in the owner's **Orders** tab, that sale shows up as fulfilled.
9. As admin, open that tenant's **Manage** page and add a manual charge
   to see the billing side.

## Known limitations (by design, for this phase)

- No email sending anywhere — employee passwords are set directly by
  the owner, not invited by email.
- No payment gateway — billing is a manual log only, exactly as asked.
- POS installability is basic (manifest + minimal service worker) — no
  offline caching yet, so it needs a network connection to work.

Everything else (deploy steps, Vercel, Neon/Supabase env vars, security
notes) is unchanged from before — see git history of this file if you're
setting up a brand-new deployment from scratch.

## POS v2: barcode scanning, products, and printed receipts

- **`/portal/products`** (owner only) — your catalog. Give each product a
  barcode (type it in manually, or scan a physical product with any
  barcode app to get the number, then paste it here once).
- **`/portal/pos`** now has a real cart:
  - Type or scan a barcode into the box and press Enter — a connected
    USB/Bluetooth barcode scanner works here with zero setup, since those
    just "type" the code and hit Enter automatically.
  - Or tap **📷** to scan with the phone's camera (needs Chrome on
    Android — iOS Safari doesn't support in-browser barcode scanning yet,
    so use the type-a-barcode box there instead).
  - "Add an item without a barcode" for anything not in the catalog.
  - Adjust quantity with +/−, remove a line, pick a customer (or leave as
    walk-in), see the live total.
  - **Complete Sale** creates the order, decrements stock for scanned
    products, and takes you straight to a **printable receipt**.
- **Receipts** exist for every order now (POS or the plain Orders form),
  on both the portal and your admin console — look for the "Receipt"
  link next to any order. Tap **🖨️ Print Receipt** — on a phone this
  opens your normal print/share sheet (print to a connected printer, or
  save as PDF to send to the customer).

## One more migration to run

In Supabase SQL Editor, after v2 and v3, also run:

3. `supabase-migration-v4.sql` — adds the product catalog and per-order
   line items.
