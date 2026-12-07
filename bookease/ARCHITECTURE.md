# BookEase — Software Architecture

> Companion documents: `AGENTS.md` (rules), `DATABASE_SCHEMA.md` (data model), `DESIGN_SYSTEM.md` (UI).
> This document records the architecture decided in Phase 0 and is the reference for all later phases.

---

## 1. Architectural Style

BookEase is a **modular monolith**: a single Next.js deployment with strong internal boundaries. This is the right trade-off for a SaaS MVP — one deployable, one database, transactional consistency for booking, and enough modularity to split services later if load requires it.

```
┌────────────────────────────────────────────────────────────────────┐
│ Browser                                                            │
│  Dashboard (RSC + client islands)      Public booking (mobile-first)│
└───────────────┬────────────────────────────────┬───────────────────┘
                │ HTTPS                          │ HTTPS
┌───────────────▼────────────────────────────────▼───────────────────┐
│ Next.js (Node runtime)                                             │
│                                                                    │
│  app/(dashboard)   app/(auth)   app/(marketing)   app/book/[slug]  │
│  route handlers: /api/health, /api/public/*, /api/appointments/*   │
│                                                                    │
│  features/<domain>   UI · server actions · queries · schemas       │
│  server/auth         sessions, password hashing, guards            │
│  server/services     availability · appointments · analytics       │
│  server/db           Prisma singleton                              │
└───────────────────────────────┬────────────────────────────────────┘
                                │ Prisma (connection pool)
                       ┌────────▼────────┐
                       │  MySQL 9.6      │
                       │  bookease       │
                       └─────────────────┘
```

**Principles**

1. **Server-first.** Pages are React Server Components; they query the database directly through feature queries. Client components exist only for interaction.
2. **One domain engine.** Availability and conflict logic live in pure server modules, not in components or route handlers.
3. **Explicit tenant boundary.** The session decides `businessId`; it is threaded through every query.
4. **Mutations are server actions.** Route handlers are reserved for public APIs, health, ICS and future webhooks.
5. **No cross-feature imports of internals.** Features may import shared UI, lib and server modules; cross-domain orchestration goes in `src/server/services/`.

---

## 2. Runtime & Deployment Assumptions

- **Local:** `next dev` on `http://localhost:3000`, MySQL 9.6 on `localhost:3306`.
- **Production target:** any Node-compatible host (Vercel Node runtime, Railway, Fly.io, VPS). One Node process + managed MySQL.
- **No edge runtime** for database routes or server actions. Node runtime is required for `node:crypto` scrypt and Prisma.
- **Static assets** served by Next.js. Uploads are deferred; v1 stores an external `logoUrl` only.
- **Background jobs** are deferred. Emails are logged through a notification abstraction in development.

---

## 3. Folder Structure

```
src/
├─ app/
│  ├─ (marketing)/                  # public landing page
│  ├─ (auth)/                       # login, register, forgot/reset password
│  ├─ (dashboard)/                  # authenticated shell + modules
│  │  ├─ layout.tsx                 # sidebar, topbar, guards
│  │  ├─ dashboard/                 # overview
│  │  ├─ appointments/              # list, new, [id]
│  │  ├─ calendar/                  # month/week/day
│  │  ├─ services/                  # services + categories
│  │  ├─ staff/                     # staff list/detail/schedules
│  │  ├─ customers/                 # list/detail
│  │  ├─ analytics/                 # KPIs + charts + reports
│  │  └─ settings/                  # business, booking, team, account
│  ├─ book/[slug]/                  # public booking flow
│  ├─ api/                          # health, public availability/bookings
│  ├─ layout.tsx · error.tsx · not-found.tsx · global-error.tsx
│  └─ globals.css
├─ components/
│  ├─ ui/                           # design-system primitives
│  ├─ layout/                       # sidebar, topbar, page header, shells
│  ├─ charts/                       # Recharts wrappers (client)
│  └─ shared/                       # cross-feature composites
├─ features/
│  └─ <domain>/
│     ├─ components/                # domain UI
│     ├─ actions.ts                 # "use server" mutations
│     ├─ queries.ts                 # server-only reads
│     ├─ schemas.ts                 # Zod schemas
│     └─ types.ts                   # domain view models
├─ server/
│  ├─ auth/                         # password, session, guards, rate limit
│  ├─ services/                     # availability, appointments, analytics
│  ├─ db.ts                         # Prisma singleton
│  └─ logger.ts                     # structured server logging
├─ lib/
│  ├─ constants.ts                  # roles, statuses, transitions, limits
│  ├─ dates.ts                      # timezone + formatting helpers
│  ├─ money.ts                      # minor-unit formatting
│  ├─ utils.ts                      # cn(), slugify(), etc.
│  └─ validation/                   # shared field schemas
└─ types/                           # global types (ActionResult, session)
```

Feature rule: a feature may own its reads/writes, but **domain rules** (e.g. "can this appointment move?") belong to `src/server/services/` so they can be tested in isolation and reused by dashboard + public API.

---

## 4. Rendering & Data Flow

### Dashboard read (e.g. appointment list)

```
URL searchParams → page (RSC) → requireUser() → feature query(businessId, filters)
→ Prisma → serialized rows → server-rendered table
```

- Filters/sort/page live in the URL, parsed by a Zod schema.
- Heavy widgets stream in `<Suspense>` with skeletons.
- No client fetch on mount; no duplicated loading spinners.

### Dashboard mutation (e.g. confirm appointment)

```
client form → server action → requireUser() + role check → Zod parse
→ domain service (transition rules, transaction)
→ prisma update + status event
→ revalidatePath(affected routes)
→ ActionResult → toast + UI refresh
```

- Server actions return `ActionResult`; they never leak stack traces.
- `revalidatePath` targets only the affected routes (`/appointments`, `/calendar`, `/dashboard`).

### Public booking

```
GET /book/[slug]            → published business + active services/staff (no PII)
GET /api/public/availability → validate query → slot engine → free slots
POST /api/public/bookings    → rate limit + honeypot + Zod → transactional booking
GET /book/[slug]/confirmation/[reference]?token=... → own booking summary
```

- Public endpoints are rate-limited by IP + business.
- The booking endpoint **recomputes** availability; it never trusts the selected slot blindly.
- A successful booking returns a reference and a one-time manage URL; only the token hash is stored.

---

## 5. Authentication & Session Design

- Custom email/password auth. No third-party identity provider in v1.
- **Password hash:** `scrypt` (N=16384, r=8, p=1, 64-byte key, 16-byte salt), stored as `scrypt$N$r$p$salt$hash`.
- **Session:** 32 random bytes → base64url token in cookie `bookease_session`.
  - Cookie: `httpOnly`, `sameSite=lax`, `secure` in production, `path=/`, 7-day expiry.
  - Database stores `sha256(token)` only, plus userId, activeBusinessId, expiry, user agent, last used.
  - Rotation on login and privilege change; revocation on logout and password reset.
- **Active business** is stored on the session row, so switching businesses is a server-side update, not a client-controlled parameter.
- **Middleware** only checks cookie presence to redirect unauthenticated users away from `/dashboard` and authenticated users away from `/login`. It is not the security boundary.
- **Guards:** `requireUser()` (valid session, active membership), `requireRole(...)`, `requireBusiness()` (published/active checks for public booking). Used in layouts, pages, actions and route handlers.
- **CSRF:** SameSite=Lax + Next.js server-action origin checks + explicit `Origin` validation on mutating route handlers.
- **Rate limiting:** in-memory sliding window per IP for login/register/reset/public booking. Documented limitation: single instance. Swap to Redis/DB-backed limiter when horizontally scaled.
- **Password reset:** 32-byte token, SHA-256 stored, 30-minute expiry, single use, generic response whether or not the email exists.

---

## 6. Multi-Tenancy Model

- `Business` is the tenant. Every domain table carries `businessId`.
- A `User` can belong to multiple businesses through `Membership` (role + active flag).
- All queries take `businessId` as an explicit first argument; there is no ambient "current tenant" global.
- Compound indexes begin with `businessId` to keep tenant scans efficient.
- Public booking resolves tenant by unique `Business.slug`; it never accepts an internal id for writes.
- Cross-tenant access is prevented by scoping plus authorization checks; an integration test in Phase 8 attempts cross-tenant reads.

**Roles**

| Capability | OWNER | ADMIN | STAFF |
|---|:--:|:--:|:--:|
| Business settings / booking rules | ✅ | ✅ | — |
| Team & roles | ✅ | — | — |
| Services & staff schedules | ✅ | ✅ | — |
| All appointments | ✅ | ✅ | own/assigned only |
| Customers | ✅ | ✅ | read |
| Analytics | ✅ | ✅ | own performance |
| Public booking config | ✅ | ✅ | — |

---

## 7. Appointment Engine (critical path)

### 7.1 Slot generation

Input: business, service(s), staff, local date, timezone.

1. Resolve the local day boundaries in the business timezone and convert to UTC.
2. Load the staff member's working-hour intervals for that weekday (minutes from local midnight).
3. Subtract time off that intersects the day.
4. Load blocking appointments overlapping the day (status in `PENDING, CONFIRMED, COMPLETED`), expanded by their buffers.
5. Walk candidate starts at `slotIntervalMinutes` (default 15) inside each available interval.
6. Keep a candidate if `[start - bufferBefore, start + totalDuration + bufferAfter]` fits inside an available interval and does not overlap a blocked range.
7. Drop candidates before `now + minLeadTimeMinutes` and beyond `maxAdvanceDays`.
8. Return UTC instants; the client renders them in business timezone.

### 7.2 Transactional booking/update

MySQL has no range-exclusion constraint, so serialization is explicit:

```ts
await prisma.$transaction(async (tx) => {
  // 1. Lock the staff row: serializes all bookings for this staff member.
  const staff = await tx.$queryRaw<{ id: string }[]>`
    SELECT id FROM StaffProfile
    WHERE id = ${staffId} AND businessId = ${businessId}
    FOR UPDATE
  `;
  if (staff.length === 0) throw new DomainError("STAFF_NOT_FOUND");

  // 2. Validate service assignment, working hours, time off, lead time.
  // 3. Re-run overlap query with expanded buffers.
  const conflicts = await tx.$queryRaw`
    SELECT id FROM Appointment
    WHERE businessId = ${businessId}
      AND staffId = ${staffId}
      AND status IN ('PENDING','CONFIRMED','COMPLETED')
      AND id <> ${excludeAppointmentId ?? ""}
      AND DATE_SUB(startsAt, INTERVAL bufferBeforeMinutes MINUTE) < ${proposedBlockedEnd}
      AND DATE_ADD(endsAt, INTERVAL bufferAfterMinutes MINUTE) > ${proposedBlockedStart}
    LIMIT 1
  `;
  if (conflicts.length > 0) throw new DomainError("SLOT_CONFLICT");

  // 4. Write appointment + items + initial status event atomically.
});
```

- Lock ordering is always staff row → appointment rows, preventing deadlocks.
- Touching intervals are **not** conflicts: existing end == new start is allowed.
- A database-level unique constraint cannot express this; the index `(businessId, staffId, startsAt, endsAt)` supports the scan, and the lock guarantees correctness.
- The UI still shows conflicts proactively, but the server is authoritative.

### 7.3 Status transitions

Defined once in `src/lib/constants.ts`:

| From | Allowed to |
|---|---|
| PENDING | CONFIRMED, CANCELLED, NO_SHOW |
| CONFIRMED | COMPLETED, CANCELLED, NO_SHOW |
| COMPLETED | — (terminal) |
| CANCELLED | — (terminal) |
| NO_SHOW | — (terminal) |

Every change writes an immutable `AppointmentStatusEvent`. Cancellation requires a reason and frees the slot.

---

## 8. Timezone Strategy

- All instants in UTC (`DATETIME(3)`).
- `Business.timezone` is the single source of truth for display and scheduling.
- Working hours/time off are authored in local business time; convert with `date-fns-tz`.
- Server renders human-readable times with the business timezone (and shows the timezone label where ambiguity is possible).
- DST handling is covered by unit tests in Phase 5 (a day can be 23 or 25 hours long).
- API payloads use ISO-8601 UTC strings and include the resolved timezone.

---

## 9. Error Handling & Observability

- Domain errors are typed (`SLOT_CONFLICT`, `OUTSIDE_HOURS`, `STAFF_NOT_ASSIGNED`, `INVALID_TRANSITION`, ...) and mapped to safe messages plus field errors.
- Unexpected errors are logged server-side with a correlation id; the client receives a generic message + id.
- Route-level `error.tsx` boundaries with retry; `global-error.tsx` for fatal shell failures.
- 404 for unknown business slug / appointment reference; no existence leaks for other tenants.
- Structured logger (`level`, `event`, `correlationId`, `businessId`, no PII/secrets).
- Health endpoint `GET /api/health` → `{ status, db, version }`.

---

## 10. Validation & Forms

- One Zod schema per input, shared between client and server. The server always re-parses.
- Field errors are keyed by input name and rendered by `FormField`.
- Forms use `useActionState`; pending state disables submit; success resets or redirects.
- List search params are parsed by a dedicated schema with defaults and clamped page size.
- Uploads, HTML and rich text are out of scope v1.

---

## 11. Testing Strategy

| Layer | Tool | Target |
|---|---|---|
| Unit | Vitest | availability engine, buffer math, DST, status transitions, money/time utils |
| Integration | Vitest + test DB | booking transaction, double-booking rejection, tenant scoping |
| E2E | Playwright | register → setup → book → complete → analytics; public booking; overlap rejection |
| Manual | Browser | responsive, empty/loading/error, keyboard flows |

Tests are introduced with the domain they protect (availability tests ship with Phase 5, E2E suite in Phase 8).

---

## 12. Decisions (ADRs)

| # | Decision | Rationale | Alternatives rejected |
|---|---|---|---|
| ADR-001 | Next.js App Router + TypeScript | Server components, server actions, one deployable, strong typing | Separate Express + React SPA (more moving parts) |
| ADR-002 | MySQL 9.6 + Prisma | MySQL already installed and running; Prisma migrations/type safety | PostgreSQL (not installed), SQLite (not production-grade for SaaS) |
| ADR-003 | Custom session auth | Full control, no vendor lock-in, secure opaque tokens | Auth.js (extra config, JWT/session ambiguity), Clerk (external dependency/cost) |
| ADR-004 | Tailwind + custom primitives | Premium bespoke design without a heavy UI kit | shadcn/ui (good, but adds generated surface area), MUI (generic look) |
| ADR-005 | Integer minor units for money | Avoids floating-point errors | Decimal floats |
| ADR-006 | UTC storage + business timezone | Correct across DST and traveling users | Store local times (ambiguous, bug-prone) |
| ADR-007 | Transaction + staff row lock for conflicts | MySQL lacks exclusion constraints; explicit serialization is correct | App-only check (race conditions), unique index (cannot express ranges) |
| ADR-008 | npm | Zero extra tooling on a fresh Windows machine | pnpm/yarn (no benefit here) |

---

## 13. Future Scalability Path (not v1)

1. Replace in-memory rate limiting with Redis.
2. Add a job queue for email/SMS/reminders.
3. Read replica for analytics; pre-aggregated daily metrics table.
4. Object storage for logos and staff photos.
5. Split public booking API if traffic diverges from dashboard.
6. Add idempotency keys to public booking POSTs.
