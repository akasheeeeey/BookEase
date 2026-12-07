# BookEase

**Simplify Scheduling. Manage Time. Grow Business.**

BookEase is a multi-tenant appointment management SaaS for salons, clinics, consultants and service businesses. Teams manage services, staff, customers, schedules and appointments from a premium dashboard, while customers book online through a branded public portal.

> **Current state:** Phase 5 — test & polish complete (2026-12-07). Secure authentication, a tenant-scoped dashboard, live appointment management and a cross-app QA pass are in place. Services, staff, customers, calendar, analytics, settings and public booking are honest "not built yet" placeholders. All dashboard figures come from MySQL; the only seeded records are clearly fictional demo data.

---

## Features

### Available now

- **Business dashboard** — live KPIs, today's schedule, 14-day revenue trend, status mix, recent and upcoming bookings (tenant-scoped MySQL data)
- **Appointments** — create, edit, search (including full names), date/status filters, pagination, confirm, complete, cancel, delete; transactional overlap rejection with service buffers
- **Authentication** — registration with a new business, login, logout, opaque hashed sessions, role-aware navigation and server guards
- **Multi-tenant & secure** — every query scoped by the session's business; OWNER/ADMIN see the business, STAFF only their own bookings
- **Responsive shell** — 264px desktop sidebar, accessible mobile drawer, table-to-card layouts, loading/empty/error states

### Planned (honest placeholders in the app)

- **Services** — categories, duration, price, buffers, staff assignment, archive
- **Staff** — profiles, weekly working hours, time off, service assignments
- **Customers** — profiles, search, visit history, notes, CSV export
- **Calendar** — month, week and day views with staff columns (Phase 5B)
- **Public booking** — mobile-first self-service portal with real-time availability
- **Analytics** — revenue, utilisation, status mix and staff performance

---

## Screenshots

All screenshots come from the seeded demo workspace (`Lumen Studio`); every customer and booking is fictional. Capture settings and the full shot list live in [`screenshots/README.md`](./screenshots/README.md).

### Dashboard

![BookEase dashboard with KPI cards, revenue trend, status mix and today's schedule](screenshots/01-dashboard.png)

### Appointments

![Appointment list with search, date and status filters, status badges and pagination](screenshots/02-appointments.png)

### Create an appointment

![New appointment form with service, date, time and price fields](screenshots/03-new-appointment.png)

### Mobile experience

<img src="screenshots/04-appointments-mobile.png" alt="BookEase appointments rendered as cards on a mobile screen" width="360" />

### Sign in

![BookEase login screen](screenshots/05-login.png)

### Landing page

![BookEase marketing landing page with the product positioning and call to action](screenshots/06-landing-page.png)

---

## Technology Stack

| Layer | Choice |
|---|---|
| Framework | Next.js (App Router) + React + TypeScript |
| Styling | Tailwind CSS with design tokens |
| Database | MySQL 9.6 |
| ORM | Prisma 7 (driver adapter: `@prisma/adapter-mariadb`) |
| Auth | Custom DB-backed sessions + scrypt password hashing |
| Validation | Zod |
| Charts | Recharts |
| Icons | lucide-react |
| Dates | date-fns + date-fns-tz |
| Tests | Vitest unit + Playwright E2E (planned; manual browser QA in Phase 5) |

**Why MySQL?** It is already installed and running in this environment, is production-grade, and supports the transactional locking BookEase needs for conflict-free booking. Prisma keeps the schema typed and migrations reproducible.

---

## Prerequisites

- Node.js 22 or newer
- npm 10 or newer
- MySQL 8 or newer
- Git

---

## Setup

### 1. Clone the repository

```powershell
git clone <your-repository-url> bookease
cd bookease
```

### 2. Create the databases and app user

Run in MySQL Workbench or the MySQL CLI as an administrator (replace the password):

```sql
CREATE DATABASE IF NOT EXISTS bookease
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE DATABASE IF NOT EXISTS bookease_shadow
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE USER IF NOT EXISTS 'bookease'@'localhost'
  IDENTIFIED BY 'REPLACE_WITH_A_STRONG_PASSWORD';
GRANT ALL PRIVILEGES ON bookease.* TO 'bookease'@'localhost';
GRANT ALL PRIVILEGES ON bookease_shadow.* TO 'bookease'@'localhost';
FLUSH PRIVILEGES;
```

> The shadow database is used only by `prisma migrate dev` and avoids granting global `CREATE`/`DROP` privileges.

### 3. Configure environment

```powershell
Copy-Item .env.example .env
```

Edit `.env`:

```env
APP_URL="http://localhost:3000"
DATABASE_URL="mysql://bookease:YOUR_PASSWORD@localhost:3306/bookease"
SHADOW_DATABASE_URL="mysql://bookease:YOUR_PASSWORD@localhost:3306/bookease_shadow"
```

### 4. Install, migrate, seed, run

```powershell
npm install                     # also runs `prisma generate`
npm run db:migrate              # creates the tables (prisma migrate dev)
npm run db:seed                 # deterministic demo data
npm run dev                     # http://localhost:3000
```

Prisma 7 reads the connection string from `prisma.config.ts` (which loads `.env`).
The application uses the `@prisma/adapter-mariadb` driver adapter; there is no
`url` in `prisma/schema.prisma`.

> **No database yet?** `npm run dev`, `npm run build`, `npm run typecheck` and
> `npm run lint` still work. Only migration, seed and `GET /api/health` need a
> live MySQL connection. Copy `.env.example` to `.env` first — the application
> intentionally refuses to connect while the URL still contains `CHANGE_ME`.

### 5. Verify

| Check | Command / URL |
|---|---|
| Landing page | <http://localhost:3000> |
| Dashboard | <http://localhost:3000/dashboard> (seed account below) |
| Design system | <http://localhost:3000/design-preview> (dev only) |
| Database health | <http://localhost:3000/api/health> → `{ "status": "ok", "db": "up" }` |
| Quality gates | `npm run typecheck`, `npm run lint`, `npm run build` |

### Demo account (after seeding)

| Role | Email | Password |
|---|---|---|
| Owner | `owner@bookease.dev` | `Demo1234!` |
| Admin | `manager@bookease.dev` | `Demo1234!` |
| Staff | `stylist@bookease.dev` | `Demo1234!` |

Demo credentials exist for local review only and must never be used in production.

---

## Scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Start the development server |
| `npm run build` | Production build |
| `npm run start` | Run the production build |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript, no emit |
| `npm run db:generate` | Regenerate Prisma Client |
| `npm run db:validate` | Validate `prisma/schema.prisma` |
| `npm run db:migrate` | `prisma migrate dev` |
| `npm run db:deploy` | `prisma migrate deploy` (production) |
| `npm run db:push` | Push schema without a migration (prototyping only) |
| `npm run db:seed` | Seed demo data |
| `npm run db:studio` | Prisma Studio |

> Vitest and Playwright suites are planned (see the roadmap). Phase 5 was a manual browser QA pass, so no test script is defined yet.

---

## Project Structure

```
.
├─ AGENTS.md                 # permanent engineering rules (read first)
├─ DEVELOPMENT_PLAN.md       # phased roadmap and task checklists
├─ PROJECT_STATUS.md         # live state, bugs, next task, handover
├─ docs/
│  ├─ ARCHITECTURE.md        # system design, auth, booking engine
│  ├─ DATABASE_SCHEMA.md     # tables, indexes, relationships, seed plan
│  └─ DESIGN_SYSTEM.md       # tokens, components, layout, accessibility
├─ prisma/                   # schema, initial migration, deterministic seed
├─ public/                   # static assets
├─ src/
│  ├─ app/                   # routes (marketing, auth, dashboard, API)
│  ├─ components/            # UI primitives, layout, charts, shared
│  ├─ features/              # domain modules (UI + actions + queries + schemas)
│  ├─ server/                # db, auth, domain services, logger
│  ├─ lib/                   # constants, date/money/utils, validation
│  └─ types/                 # shared types
└─ tests/                    # unit and E2E (future phases)
```

---

## Core Design Decisions

- **Modular monolith** with server components and server actions; no separate API server.
- **Tenant isolation** through a session-derived `businessId` on every query; client input never selects the tenant.
- **Opaque sessions** stored hashed in the database; `httpOnly` cookies; password hashing with `scrypt`.
- **Conflict-free booking** via a transaction that locks the business row and re-checks overlapping appointments with buffers.
- **UTC storage** with a business-level IANA timezone for correct display and slot generation.
- **Money in integer minor units** to avoid floating-point errors.
- **Bespoke design system** — no generic admin template. White/navy palette, disciplined components, real empty/loading/error states.

Full details: [`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md).

---

## Roadmap

| Phase | Scope | Status |
|---|---|---|
| 0 | Architecture, docs, structure, schema plan | ✅ Complete |
| 1 | Foundation, design system, database, app shell | ✅ Complete |
| 2 | Authentication, onboarding, settings | ✅ Core auth complete; settings deferred |
| 3 | Admin dashboard, services and staff | 🟡 Dashboard complete; services/staff next |
| 4A | Appointment management (requested) | ✅ Complete |
| 4 | Customer management | Planned |
| 5 | Test, polish & QA (requested) | ✅ Complete |
| 5B | Availability engine and calendar | Planned |
| 6 | Public booking portal | Planned |
| 7 | Analytics and reports | Planned |
| 8 | Accessibility, E2E, production readiness | Planned |

See [`DEVELOPMENT_PLAN.md`](./DEVELOPMENT_PLAN.md) for tasks and acceptance criteria.

---

## Security Notes

- Never commit `.env`; only `.env.example` is tracked.
- All dashboard routes require a valid session and an active membership; roles are enforced server-side.
- Appointment conflict checks run inside a transaction that locks the business row.
- Customer and booking data is tenant-scoped; public booking, when built, will expose only the caller's own tokenised link.
- `.env.example` contains placeholders only (`CHANGE_ME`); the app refuses to connect until real credentials are supplied locally.
- The generated Prisma client (`src/generated/`) is not committed — `npm install` runs `prisma generate` via `postinstall`.
- Report vulnerabilities privately to the project owner.

---

## License

Proprietary — all rights reserved. Not for redistribution without permission.
