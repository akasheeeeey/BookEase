# DEVELOPMENT_PLAN.md — BookEase Phased Roadmap

> Execution order is fixed. Each phase must end with passing typecheck/lint and an updated `PROJECT_STATUS.md`.
> A phase may span multiple sessions. Stop at the last completed checklist item and record it.

**Legend:** `[x]` done · `[~]` in progress · `[ ]` not started · 🚧 blocker

---

## Phase 0 — Initialization & Architecture ✅ (completed 2026-12-05)

**Goal:** lock the stack, architecture, schema plan and session process. No app code.

- [x] Inspect environment (empty folder, Windows, MySQL 9.6 running, Node/Git absent → Node LTS installed via winget)
- [x] Finalize stack: Next.js + TypeScript + Tailwind + Prisma + MySQL, custom session auth
- [x] Design modular-monolith architecture and multi-tenancy model
- [x] Create initial folder structure
- [x] Create `AGENTS.md`, `DEVELOPMENT_PLAN.md`, `PROJECT_STATUS.md`, `README.md`
- [x] Write `docs/ARCHITECTURE.md`, `docs/DATABASE_SCHEMA.md`, `docs/DESIGN_SYSTEM.md`
- [x] Prepare database schema plan and seed plan
- [x] Prepare phased roadmap with acceptance criteria

**Exit criteria:** documents reviewed and approved by the user. **No application code yet.**

---

## Phase 1 — Foundation, Design System & Database ✅ (completed 2026-12-06)

**Goal:** a running, deployable skeleton with a real database, the design system, and the dashboard shell. No business modules.

> **Status 2026-12-06:** all deliverables are built and the database is live. `typecheck`, `lint` and `build` pass; the migration is applied, the seed has run, and `/api/health` returns `200 { status: "ok", db: "up" }`.

### 1.1 Project scaffold
- [x] Initialize Next.js (App Router, TypeScript, Tailwind, ESLint, `src/`, `@/*` alias) in the project root without overwriting root docs
  - Scaffolded with `create-next-app` in a temp directory and copied only generated app files into the repo (root docs preserved)
- [x] Pin Node engine, add npm scripts: `dev`, `build`, `start`, `lint`, `typecheck`, `db:migrate`, `db:seed`, `db:studio`
- [x] Configure `next.config.ts`, `tsconfig.json` (strict), Tailwind v4 theme tokens, `postcss`
- [x] Add `.env.example` verification; ensure `.env` is ignored
- [x] Root metadata, favicon, Inter font, base `globals.css`

### 1.2 Design system primitives (`src/components/ui`)
- [x] `Button` (primary/secondary/ghost/danger, sizes, loading, icon slots)
- [x] `Input`, `Textarea`, `Select`, `Checkbox`, `FormField` (label, hint, error)
- [x] `Card`, `Badge` (status variants), `Avatar`, `Skeleton`, `Spinner`
- [x] `Modal`/`Dialog` (focus trap, Esc, scroll lock), `ConfirmDialog`
- [x] `DropdownMenu`, `Tabs`, `Tooltip`, `Toast` provider
- [x] `Table` primitives (header, row, sortable header, pagination, empty state)
- [x] `EmptyState`, `ErrorState`, `PageHeader`, `StatCard`
- [x] Storybook is **not** required; add a `/design-preview` dev-only page instead

### 1.3 App shell
- [x] Root layout, providers (toast), error boundary, `not-found`, `global-error`
- [x] Dashboard layout: navy sidebar, business switcher, nav groups, user menu, mobile drawer
- [x] Top bar: page title, search entry, notifications placeholder, avatar menu
- [x] Dashboard skeleton page with sample stat cards and chart placeholders (replaced by the live Phase 3 dashboard)
- [x] Marketing landing page (hero, feature grid, CTA) using the design system
- [x] Route-level `loading.tsx` and `error.tsx` for dashboard

### 1.4 Database foundation
- [x] Enable Prisma + MySQL connector, `prisma/schema.prisma` from `docs/DATABASE_SCHEMA.md`
- [x] Initial migration `init` — applied to MySQL (`prisma/migrations/20261205000000_init`)
- [x] `src/server/db.ts` singleton with dev hot-reload guard
- [x] Seed script: one demo business, owner, 2 staff, 6 services, 12 customers, 30 appointments across statuses (executed)
- [x] `GET /api/health` checks DB with a cheap query (returns `200 { status: "ok", db: "up" }`)
- [x] Document DB user creation SQL in README (requires user-provided MySQL root password)

**Acceptance:** `npm run dev` shows landing page and dashboard shell at desktop/mobile; `/api/health` returns `{ status: "ok", db: "up" }`; migration + seed run clean; typecheck and lint pass.
**Acceptance status:** ✅ all verified on 2026-12-06.
**Session budget:** 2–3. **Stop point:** scaffold + shell + primitives; database next session if needed.

---

## Phase 2 — Authentication, Onboarding & Settings 🚧 (core auth complete)

**Goal:** secure multi-tenant auth with business onboarding and settings.

> **Status 2026-12-06:** registration, login, logout, password hashing, opaque sessions, route protection, role guards, Zod validation and the optimistic proxy redirect are implemented and verified against live MySQL. Password reset, settings, staff membership and account editing remain.

- [x] `User`, `Business`, `Membership`, `Session`, `PasswordResetToken` models finalized
- [x] `src/server/auth/password.ts` (scrypt hash/verify), `session.ts` (create/rotate/revoke, cookie helpers)
- [x] `requireUser()`, `requireRole()`, `getOptionalUser()` guards; `server-only`
- [x] Registration: business name, slug, owner name, email, password, timezone, currency
  - [x] Zod validation and slug availability check (slug generated server-side with a unique suffix fallback; no separate live preview)
  - [x] Transaction: create Business + User + OWNER Membership + default staff profile + working hours
  - [x] Sign in immediately after registration
- [x] Login (generic errors, rate limit, remember session), logout (revoke + clear cookie)
  - [x] In-process fixed-window limiter; move to a shared store before horizontal scaling
- [ ] Password reset request + token-based reset (hashed token, 30-min expiry, single use)
- [x] Optimistic proxy redirect for `(dashboard)` routes — implemented as `src/proxy.ts` (Next 16 convention); auth pages self-redirect valid sessions, avoiding stale-cookie loops
- [x] Route protection in layout/pages/actions; role matrix enforced server-side
- [ ] Settings: business profile (name, slug, timezone, currency, contact, public description, logo URL), booking preferences (slot interval, lead time, max advance days)
- [ ] Staff accounts: invite/add staff membership, activate/deactivate, role change (OWNER only)
- [ ] Account: change name, email, password
- [x] Auth pages styled (split-screen navy brand panel + white form), validation, pending states, toasts
- [x] Security review (implemented scope): httpOnly/sameSite/secure cookie, hashed session tokens, generic login errors, timing-equalised unknown-user check, CSRF-safe server actions, 30-day expiry, sign-out revocation
- [ ] Security review follow-up: reset-token lifecycle and session revocation on password change

**Acceptance:** register → dashboard; logout → login; wrong password shows generic error; protected URL redirects when signed out; staff role cannot open settings; password reset works end-to-end.
**Acceptance status (2026-12-06):** ✅ register → dashboard, ✅ logout → login, ✅ generic wrong-password error, ✅ protected redirects, ✅ staff blocked from settings. ❌ password reset pending.
**Session budget:** 2 (1 used).

---

## Phase 3 — Admin Dashboard, Services & Staff 🚧 (dashboard complete)

**Goal:** a professional live dashboard, then complete CRUD for the resources appointments depend on, including schedules.

> **Status 2026-12-06:** the live tenant-scoped admin dashboard is implemented and verified. Service and staff management remain.

### Admin dashboard (delivered)
- [x] Overview KPIs from real data: total appointments, today's appointments, active customers, 30-day revenue
- [x] Revenue = completed appointments only, integer minor units, business currency, compared with the previous 30 days
- [x] 14-day revenue trend (Recharts) bound to real completed-appointment data
- [x] 30-day appointment status breakdown with counts and percentages
- [x] Recent appointments table (desktop) + cards (mobile) with customer, service, staff, status, amount
- [x] Upcoming appointments (pending/confirmed, future `startsAt`) with relative day/time
- [x] All queries scoped by `session.business.id`; "today" and day buckets use the business timezone
- [x] Loading skeleton, empty states for every panel, route error boundary
- [x] Sidebar exposes every module including Settings; mobile drawer verified at 1000px; role-restricted items hidden from STAFF
- [x] Demo fixtures removed (`src/lib/demo.ts` deleted); no fake statistics or demo labels remain

### Services
- [ ] Service categories CRUD + ordering
- [ ] Service CRUD: name, description, duration, price, buffer before/after, color, active/archived
- [ ] Validation (positive duration 5–480, price ≥ 0, unique name per business)
- [ ] List with search, category filter, active filter, sort, pagination, empty state
- [ ] Archive instead of delete when referenced by appointments
- [ ] Staff assignment per service

### Staff
- [ ] Staff list + detail pages (profile, services, weekly hours, time off, upcoming appointments)
- [ ] Staff CRUD: display name, title, bio, email, phone, color, active
- [ ] Service assignment multi-select with validation
- [ ] Weekly working hours editor per weekday (multiple intervals, e.g. 09:00–13:00 + 14:00–18:00)
- [ ] Time off / schedule exceptions: full-day or partial, reason; block availability
- [ ] Guard against invalid intervals (end > start, no overlaps)

**Acceptance:** dashboard KPIs reconcile with seeded data (✅ verified); create service + staff, assign services and hours; archive rules hold; all lists support search/filter/sort; typecheck/lint pass.
**Session budget:** 3 (1 used).

---

## Phase 4A — Appointment Management (requested) ✅ (completed 2026-12-07)

> Delivered ahead of the numbered plan at the user's request. The original Phase 4 (customer CRM) and Phase 5B (calendar/availability) remain below.

**Goal:** simple, professional and fully functional appointment management for the current business.

- [x] Tenant-scoped appointment list: search by customer name/phone/email/reference, filter by date and status, pagination, newest first
- [x] Create appointment page: customer name, phone, optional email, service, date, start/end time, price, status
- [x] Edit appointment page with submitted values preserved on validation/conflict errors
- [x] Cancel and delete actions with confirmation dialogs and result toasts
- [x] Status actions limited to `PENDING → CONFIRMED → COMPLETED` and cancellation, plus immutable `AppointmentStatusEvent` rows
- [x] Overlap rejection for the business inside a transaction with a business-row lock (buffers included, cancelled/no-show excluded)
- [x] Automatic `Customer` upsert by phone/email and `AppointmentItem` service snapshot
- [x] STAFF see and manage only their own appointments; OWNER/ADMIN see the business calendar; foreign edit URLs 404
- [x] Responsive table → cards, empty/loading/error states, accessible fields and pending buttons
- [x] Verified in the browser (create, edit, conflict, status, cancel, delete, search, date/status filters, pagination) and with typecheck/lint/build

**Acceptance:** ✅ All requested operations work against live MySQL; overlapping slots are rejected; appointment data is tenant-scoped; quality gates pass. No separate customer/service management modules were added.
**Session budget:** 1 (used).

---

## Phase 4 — Customer Management

**Goal:** customer CRM with history and search.

- [ ] Customer CRUD: first/last name, email, phone, notes, tags, marketing consent
- [ ] Deduplicate by (businessId, email) and (businessId, phone) where present
- [ ] List: search by name/email/phone, filters (has upcoming, created range), sort, pagination
- [ ] Customer detail: profile, stats (visits, no-shows, lifetime value), appointment history, notes
- [ ] Quick-create customer from the appointment form (modal)
- [ ] Archive customer with history preservation; restore
- [ ] CSV export of customer list (respecting filters)
- [ ] Empty/error/loading states

**Acceptance:** create/edit/search customer; duplicate email blocked with field error; history reflects seeded appointments; export downloads valid CSV.
**Session budget:** 1–2.

---

## Phase 5 — Test, Polish & QA ✅ (completed 2026-12-07)

> Requested ahead of the numbered plan: a full cross-app test-and-polish pass over everything shipped in Phases 1–4A. The original availability/calendar scope moved to Phase 5B below.

**Goal:** prove the whole application works end to end, fix real bugs, and leave it portfolio-ready.

- [x] Auth: logout, invalid credentials, empty-field validation, temporary registration, session revocation, stale-cookie behaviour
- [x] Dashboard: reconcile every KPI, revenue window, status mix and list with live MySQL; verify the new-workspace empty state
- [x] Appointments as OWNER: create, edit, validation preservation, overlap rejection, status, cancel, delete, full-name search, date/status filters, pagination
- [x] Appointments as STAFF: own-booking scope, auto-assigned staff, foreign edit 404, create/delete
- [x] RBAC: STAFF nav and URL redirects; ADMIN full access; OWNER access
- [x] Navigation: every route, marketing links, custom 404, deep-link return after login
- [x] Responsive review at mobile (~582px) and desktop (1440px)
- [x] Loading, empty and error-state review; form-specific skeletons added
- [x] Fix React 19 form-reset reverting selects on validation/conflict errors
- [x] Fix full-name customer search (tokenised match)
- [x] Preserve filters in the login `next` parameter
- [x] Add dashboard/404 metadata titles and fix the duplicated marketing title
- [x] Mobile drawer dialog semantics and focus management
- [x] Refresh stale phase copy in marketing and placeholder routes
- [x] Typecheck, lint and production build; `/api/health` green
- [x] Remove QA workspace/customers/appointments and re-run the deterministic seed
- [x] Update `PROJECT_STATUS.md`, `DEVELOPMENT_PLAN.md` and `README.md`

**Acceptance:** ✅ All tested flows pass with no application console errors; seven targeted fixes shipped; data restored to the deterministic baseline; quality gates green.
**Session budget:** 1 (used).

---

## Phase 5B — Availability Engine & Calendar (future)

**Goal:** the heart of the product — conflict-safe availability and a professional calendar.

### Domain engine (test-first)
- [ ] `src/server/services/availability.ts`: generate slots from working hours + time off + bookings + service duration/buffers + lead time
- [ ] `src/server/services/appointments.ts`: create/update/cancel with transactional staff lock and overlap check
- [ ] Status transition guard + immutable status events
- [ ] Unit tests: overlap boundaries (touching is allowed), buffers, time off, DST, closed days, concurrent booking simulation

### Appointment UI
> **Delivered early by Phase 4A:** the list (search/date/status/pagination), create/edit form, status actions with confirmations and toasts. The items below that remain are the availability engine, staff/service pickers, detail drawer and calendar.
- [ ] Appointment list: date range, status, staff, service filters; search customer; sort; pagination
- [ ] Create/edit appointment dialog or page: customer picker, service multi-select, staff picker (filtered by service), date + available slot, notes, price summary
- [ ] Inline validation: staff/service mismatch, past date, unavailable slot, conflict
- [ ] Detail drawer/page: timeline, customer, services, price, status actions, internal notes
- [ ] Status actions with confirmation: confirm, complete, cancel (reason), no-show
- [ ] Toast + optimistic refresh of affected views
- [ ] Dashboard "Today" widget wired to real data

### Calendar
- [ ] Month / week / day views with staff columns (week/day)
- [ ] Navigate today/prev/next, date picker, staff filter, status colors
- [ ] Click empty slot → prefilled new appointment; click event → detail
- [ ] Responsive: day agenda on mobile
- [ ] Server-side range query with indexes

**Acceptance:** cannot create overlapping active appointments for the same staff member (verified with two tabs); buffer and time-off rules respected; status workflow enforced; calendar renders correctly across timezones; unit tests green.
**Session budget:** 3. **Highest-risk phase — do not rush.**

---

## Phase 6 — Public Booking Portal

**Goal:** customers self-book without an account.

- [ ] Branded public page `/book/[slug]`: business header, services, staff, date/time, details, confirmation
- [ ] Multi-step flow with progress indicator and back navigation
- [ ] Availability endpoint `GET /api/public/availability` (no PII, rate-limited, validated)
- [ ] Booking endpoint `POST /api/public/bookings` (server-side revalidation + conflict lock, honeypot, rate limit)
- [ ] Customer upsert by email/phone within the business
- [ ] Confirmation page with booking reference and add-to-calendar (ICS download)
- [ ] Manage booking page via hashed token: view, cancel (policy-aware), reschedule if time permits
- [ ] Business not found / booking closed / no availability states
- [ ] Mobile-first polished UI, accessible steps
- [ ] Optional: email notification abstraction (log-only in dev; provider decision deferred)

**Acceptance:** a guest can book a real slot; the slot disappears from availability; the appointment appears in the dashboard; double-submit cannot create duplicates; cancel link works; rate limits and validation verified.
**Session budget:** 2–3.

---

## Phase 7 — Analytics & Reports

**Goal:** decision-support dashboards using real data.

- [ ] KPI queries: revenue, appointments completed, cancellation rate, no-show rate, new vs returning customers, staff utilization
- [ ] Date-range and staff/service filters persisted in URL
- [ ] Recharts: revenue trend, appointments by status, bookings by weekday/hour heatmap-ish bar, top services, staff performance
- [x] Dashboard home: today's schedule, upcoming, KPIs, recent activity — delivered in Phase 3 with live data
- [ ] Reports page: appointment ledger + revenue by service/staff with CSV export
- [ ] Empty/insufficient-data states, loading skeletons, error boundaries
- [ ] Query performance review (no N+1; aggregate in SQL)

**Acceptance:** KPI numbers reconcile with a manually computed seeded dataset; filters change all charts consistently; exports match filtered data.
**Session budget:** 2.

---

## Phase 8 — Polish, QA & Production Readiness

- [ ] Full responsive pass (360, 768, 1024, 1440)
- [ ] Accessibility pass: keyboard nav, focus order, labels, contrast, dialogs, aria-live
- [ ] Global error handling, 404/500 pages, correlation ids, safe logging
- [ ] Security pass: authorization on every action/route, rate limits, headers, dependency audit
- [ ] Performance: query plans, indexes, Suspense boundaries, bundle check
- [ ] Playwright E2E: register → add service/staff → book → complete → analytics; public booking flow; overlap rejection
- [ ] Seed demo account + demo data for reviewers
- [ ] Final README, screenshots, deployment notes, environment checklist
- [ ] `PROJECT_STATUS.md` final sign-off

**Acceptance:** E2E suite green; Lighthouse accessibility ≥ 95 on key pages; no critical security findings; clean production build.
**Session budget:** 2–3.

---

## Dependency Map

```
Phase 0 → Phase 1 → Phase 2 → Phase 3 → Phase 4 → Phase 5B → Phase 6 → Phase 7 → Phase 8
                                    └──────────────┘
                        Phase 5 (QA) runs across every shipped surface
```

Phase 6 depends on Phases 3–5B. Phase 7 depends on Phases 5B–6 data. Do not start a dependent phase early.

**Scope changes:** Phase 4A (appointment management) was delivered at the user's request before the Phase 3 service/staff remainder and the original Phase 4 customer CRM. Phase 5 was repurposed on 2026-12-07 as a full test-and-polish pass; the original availability/calendar scope is now Phase 5B. Staff/service pickers and calendars still follow the numbered plan.

## Deferred / Out of Scope (v1)

- Online payments / deposits
- Email & SMS delivery provider (abstraction only)
- Recurring appointments
- Multi-location businesses
- Calendar sync (Google/Outlook)
- Customer accounts / loyalty
- Subscription billing
- Background job queue
- Mobile apps

Record any scope change in `PROJECT_STATUS.md` under "Decisions".
