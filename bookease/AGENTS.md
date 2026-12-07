# AGENTS.md — BookEase Permanent Engineering Rules

> **Read this file first, every session.** Then read `DEVELOPMENT_PLAN.md` and `PROJECT_STATUS.md`.
> Continue from the exact unfinished task in `PROJECT_STATUS.md`. Never rebuild from scratch.

---

## 1. Project Identity

- **Product:** BookEase — appointment management SaaS for salons, clinics, consultants and service businesses.
- **Tagline:** Simplify Scheduling. Manage Time. Grow Business.
- **Project root:** the repository root (the folder containing this file)
- **Primary entity:** a **Business** (tenant). Every business has staff, services, customers and appointments.
- **Two surfaces:** authenticated business dashboard (`/dashboard/*`) and public booking portal (`/book/[slug]`).

## 2. Technology Stack (locked unless an ADR is added to `docs/`)

| Concern | Decision |
|---|---|
| Framework | Next.js (App Router, latest stable LTS line) + React |
| Language | TypeScript, `strict: true` |
| Styling | Tailwind CSS + CSS variables for design tokens |
| Database | MySQL 9.6 (installed locally) |
| ORM | Prisma |
| Auth | Custom, database-backed opaque sessions (no third-party auth dependency) |
| Validation | Zod (shared client/server schemas) |
| Charts | Recharts |
| Icons | lucide-react |
| Dates | date-fns + date-fns-tz |
| Tests | Vitest (unit, from Phase 5) + Playwright (critical E2E, Phase 8) |
| Package manager | npm (use `npm ci` in CI, `npm install` locally) |

**Dependency rule:** do not add a library for something the platform or ~50 lines of local code already solves. Every new dependency must be justified in `PROJECT_STATUS.md`.

## 3. Environment Notes

- Windows 10/11, PowerShell 5.1. Some commands need `;` separators, not `&&`.
- If the checkout path contains spaces, always quote paths in shell commands.
- Node.js and Git may have been installed during initialization. If a command is not found, open a **new** terminal so PATH refreshes before reinstalling anything.
- MySQL 9.6 runs as the `MySQL96` Windows service on `localhost:3306`.
- The MySQL `root` password is **not stored in this repository**. Database credentials live only in `.env` (git-ignored).
- `.env` is never committed. `.env.example` documents required variables.

## 4. Architecture Rules

BookEase is a **modular monolith** — one Next.js app, clear internal boundaries.

```
UI (app + features)  →  server actions / route handlers  →  domain services  →  repositories  →  Prisma  →  MySQL
```

- **UI components never import Prisma.** They call server actions, queries in `features/*`, or shared server modules.
- **Domain logic lives in `src/server/services/`** (availability, conflict detection, analytics, status transitions). It must be unit-testable without Next.js.
- **Data access lives in `src/features/<domain>/queries.ts`** and `src/server/repositories/` when shared. All tenant queries require an explicit `businessId`.
- **Feature-sliced folders:** each domain owns its components, actions, queries, schemas and types under `src/features/<domain>/`.
- **Reusable primitives** live in `src/components/ui/`. No one-off copies of buttons, modals, inputs, badges or tables.
- **Route groups** isolate surfaces: `(marketing)`, `(auth)`, `(dashboard)`, plus `book/[slug]` for public booking.
- **Server Components by default.** Add `"use client"` only for interaction, browser APIs or chart rendering.
- **Mutations** use server actions. Use route handlers only for public/external APIs, file streaming, webhooks or ICS export.
- **No client-side waterfall fetching** for dashboard pages. Query on the server and stream with `<Suspense>`.
- **No `businessId` accepted from client input.** Always derive the tenant from the session.

## 5. Multi-Tenancy & Security Rules (non-negotiable)

1. Every tenant-owned table has `businessId` and an index starting with `businessId`.
2. Every read/write is scoped by the session's `businessId`; never trust a query param for tenant identity.
3. `requireUser()` / `requireRole()` run in every protected page, layout, action and route handler. Middleware is an optimistic redirect only, never the authorization boundary.
4. Sessions: 32-byte random token in an `httpOnly`, `sameSite=lax`, `secure` (production) cookie. Only a SHA-256 hash of the token is stored in the database.
5. Passwords: `node:crypto` `scrypt` with a 16-byte random salt, N=16384, r=8, p=1, 64-byte key. Compare with `timingSafeEqual`. Never log credentials.
6. Login errors are generic ("Invalid email or password"). Do not reveal whether an account exists.
7. Rate-limit login, registration, password reset and public booking endpoints.
8. Validate every input with Zod on the server, even when the client also validates.
9. Escape output by default (React). Never use `dangerouslySetInnerHTML` without sanitization and a documented reason.
10. Public booking exposes only: business public profile, active services, active staff, availability and the caller's own booking token. Never expose customer lists or other bookings.
11. Public booking manage/cancel links use a 32-byte random token; store only its hash.
12. Role matrix: `OWNER` (all settings, staff, analytics) · `ADMIN` (operations, no ownership transfer) · `STAFF` (own calendar + assigned appointments). Enforce on the server.

## 6. Date, Time & Money Rules

- Store all instants in **UTC** as `DateTime` with MySQL `DATETIME(3)`.
- Every business has an IANA `timezone` (e.g. `Asia/Kolkata`). All display and slot generation uses that timezone.
- Never store local wall-clock time as if it were UTC. Convert at the boundary with `date-fns-tz`.
- Week starts Monday. Business hours are stored per weekday (0 = Sunday … 6 = Saturday) as local `HH:mm`.
- Money is stored as integer minor units (`priceCents`, `currency` ISO-4217). Never use floats for money.
- Durations are integer minutes.

## 7. Appointment Conflict Rules (core invariant)

An appointment occupies `startsAt - bufferBeforeMinutes` through `endsAt + bufferAfterMinutes` for its staff member.

Two appointments **conflict** when they share a staff member and:

```
existing.blockedStart < proposed.blockedEnd
AND existing.blockedEnd > proposed.blockedStart
```

- Blocking statuses: `PENDING`, `CONFIRMED`, `COMPLETED`. `CANCELLED` and `NO_SHOW` do not block.
- Conflict checks must run **inside a transaction** that first locks the staff row (`SELECT id FROM StaffProfile WHERE id = ? FOR UPDATE`) so concurrent requests serialize.
- Also validate: staff is active and assigned to the service, the slot is inside working hours, and it does not intersect time off.
- The database has supporting indexes; MySQL cannot express range-exclusion constraints, so the transactional check is the source of truth.
- Never implement conflict checking only in the browser.

## 8. Status Workflow

```
PENDING ──► CONFIRMED ──► COMPLETED
   │            │
   └────────────┴──────► CANCELLED
                │
                └──────► NO_SHOW
```

- Allowed transitions are defined once in `src/lib/constants.ts` and enforced server-side.
- Every status change writes an immutable `AppointmentStatusEvent` with actor, from, to, reason and timestamp.
- Cancelling frees the slot. Completed/no-show appointments keep their history.

## 9. UI & Design Rules

- **White canvas + navy accents.** Canvas `#F7F9FC`, surfaces `#FFFFFF`, primary navy `#0B1F3A`, action blue `#2563EB`.
- Enterprise layout: 264px sidebar, 64px top bar, 32px content padding, max content width 1440px.
- Typography: Inter, tight display headings, 14px base UI text, `text-slate-600` for secondary copy.
- Cards: white, 1px `#E5EAF1` border, `rounded-xl`, subtle shadow. No heavy drop shadows.
- Tables: sticky header, 44px rows, hover state, right-aligned numerics, status badges, empty state row.
- Charts: navy/blue palette, no 3D, no chartjunk, labeled axes, tooltips, accessible legends.
- Every list view needs a designed **empty**, **loading (skeleton)** and **error** state.
- Every destructive action needs a confirmation dialog and a toast result.
- Buttons must be real: disabled while pending, visible focus ring, keyboard accessible, 44px minimum touch target on mobile.
- Responsive: sidebar collapses to a drawer below `lg`; tables scroll horizontally and expose key fields as cards on small screens.
- Follow `docs/DESIGN_SYSTEM.md`. If a new pattern is needed, add it to the design system, do not inline a one-off.
- Avoid generic template looks: no purple gradients everywhere, no emoji icons, no random rounded blobs, no placeholder lorem ipsum.

## 10. Coding Conventions

- TypeScript strict. No `any`, no non-null assertions unless proven. Prefer `unknown` + narrowing.
- Server-only modules start with `import "server-only";`.
- Files: kebab-case (`appointment-card.tsx`). Components: PascalCase export. Constants: `SCREAMING_SNAKE_CASE`.
- Imports use the `@/` alias. Order: external → internal → relative → styles.
- Server actions return a discriminated result:

```ts
type ActionResult<T = void> =
  | { ok: true; data: T }
  | { ok: false; error: { code: string; message: string; fieldErrors?: Record<string, string[]> } };
```

- Never throw raw errors across the server/client boundary. Log the real error server-side with a correlation id; return a safe message.
- Forms use React 19 `useActionState` + a shared Zod schema. Show field-level errors, keep user input on failure.
- List state (search, filter, sort, page) lives in the URL as search params so it is shareable and back-button friendly.
- Server-side sorting/filtering only from a whitelist of columns. Page size default 20, max 100.
- Use `aria-*`, `<label>`, focus management in dialogs, and `aria-live` for toasts.
- Small focused files. If a component exceeds ~250 lines, split it.
- No commented-out code, no `console.log` in committed code. Use the structured logger.
- No secrets, tokens or personal data in logs.

## 11. Database Rules

- Schema source of truth: `prisma/schema.prisma`. Integration tests/seed in `prisma/seed.ts`.
- Use `cuid()` ids unless a natural public key is required (`Business.slug`).
- Every table: `createdAt`, `updatedAt` where mutable. Add `deletedAt` only where soft delete is specified (services, staff, customers).
- Deleting a staff member or service that has appointments = archive (`deletedAt` / `isActive=false`), never hard delete.
- Migrations are committed. Never edit an applied migration; create a new one.
- Seed data must be deterministic and safe to re-run (`upsert`).
- Add indexes for every real query path: `(businessId, startsAt)`, `(businessId, staffId, startsAt, endsAt)`, `(businessId, status)`, customer search fields.
- Use `prisma.$transaction` for multi-step writes (booking, status change, staff-service assignments).

## 12. Definition of Done (per task)

A task is done only when:

- [ ] TypeScript passes (`npm run typecheck`).
- [ ] Lint passes (`npm run lint`).
- [ ] The happy path and at least one failure path were exercised in the browser.
- [ ] Loading, empty and error states exist for any new view.
- [ ] Input validation is enforced server-side.
- [ ] Tenant scoping and role checks are present.
- [ ] `PROJECT_STATUS.md` is updated (files, tests, next task).
- [ ] No secrets or local credentials were committed.

## 13. Session Protocol

**At session start:** read `AGENTS.md` → `DEVELOPMENT_PLAN.md` → `PROJECT_STATUS.md`; inspect the files listed as last modified; continue the exact next task.

**At session end (or when asked to stop):** save changes → update `PROJECT_STATUS.md` → update phase checkboxes in `DEVELOPMENT_PLAN.md` → record bugs/blockers → provide handover summary + continuation prompt.

**Never:** regenerate working files wholesale, rewrite the schema without a migration, start a new phase while the current phase has failing checks, or claim a feature works without running it.

## 14. Startup Commands (target, after Phase 1 scaffold)

```powershell
cd "path\to\bookease"
npm install
npx prisma migrate dev
npx prisma db seed
npm run dev          # http://localhost:3000
```

Quality gates:

```powershell
npm run typecheck
npm run lint
npm run test
```

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
