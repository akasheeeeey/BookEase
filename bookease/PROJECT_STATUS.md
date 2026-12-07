# PROJECT_STATUS.md — BookEase

**Last updated:** 2026-12-07 (Session 7)
**Current phase:** Phase 5 — Test, polish & QA ✅ **complete** (requested scope)
**Next phase:** Phase 3 remainder — service & staff management ⏸ **Not started**
**Overall progress:** ~45% — secure auth, live tenant-scoped dashboard, complete appointment management and a full cross-app QA pass

---

## 1. Session Summary

### Session 7 — Documentation publication prep (2026-12-07)

Prepared the internal project docs for public GitHub publication. Documentation-only session: no application code, database configuration, `.env`, Prisma schema or build settings were changed.

- Removed machine-specific absolute paths (local checkout folder, Node/npm/Git/MySQL install locations) from `AGENTS.md` and `PROJECT_STATUS.md` and replaced them with generic project-root references and `PATH` notes.
- Preserved the full session history, QA findings, bug log, decisions log, roadmap and handover; only local-environment wording changed.
- `DEVELOPMENT_PLAN.md` needed no path changes — its Phase 0 note about the Node/Git install method is historical context, not a machine-specific path.

### Session 6 — Phase 5: Test, polish & QA (2026-12-07)

A full test-and-polish pass over the shipped surfaces: authentication, dashboard, appointments, tenancy/RBAC, navigation, responsive layout and the loading/empty/error states.

**Verified**

- Auth: logout, generic invalid-credential error, empty-field validation, a real temporary registration (new business + owner + staff profile), session persistence, and a stale revoked session correctly landing on `/login`.
- Dashboard: every KPI reconciled against live MySQL (30 appointments, 16 completed, 1 today/pending, 9 active customers, ₹27,400/30 days vs ₹14,400 previous), 14-day revenue series, status mix, recent/upcoming lists, and empty states in a brand-new workspace.
- Appointments as OWNER: create, edit, validation preservation, overlap rejection with a named conflict, status change, cancel, delete, full-name search, date/status filters, pagination (30 rows across two pages).
- Appointments as STAFF (`stylist@bookease.dev`): only their own 13 bookings, auto-assigned staff profile, foreign edit URL returns 404, delete works on their own row.
- RBAC: ADMIN sees all modules and 30 bookings; STAFF navigation hides Analytics/Settings and both URLs redirect to `/dashboard`; OWNER can open them.
- Navigation: every sidebar/top-bar route loads, marketing links resolve, unknown routes render the custom 404, and an unauthenticated deep link survives login (`/login?next=%2Fappointments%3Fq%3DSneha%26status%3DPENDING` → same filtered list).
- Responsive: mobile card/table switching, stacked filters, drawer focus behaviour and desktop 1440px layouts (sidebar, KPI grid, table, split form) checked visually.
- Console: no application errors across the auth, dashboard and appointment flows.

**Fixed**

1. **React 19 form reset wiped selects.** `useActionState` forms were submitted through the `action` prop, so React reset the form after each action and uncontrolled `<select>` elements jumped back to their first option on validation/conflict errors. Appointment and registration forms now submit from `onSubmit` inside `startTransition`, and the service/status/timezone/currency selects are controlled. Verified: a conflict keeps Hair Colour, Confirmed, 15:00 and the price on screen.
2. **Full-name search returned nothing.** Customer names are stored as `firstName`/`lastName`, so `q=Sneha Menon` matched neither column. Search now tokenises the query, requires every token across name/email/phone/reference, and additionally normalises punctuation in phone numbers.
3. **Proxy dropped filters on the login round-trip.** `next` was built from `pathname` only; it now includes the query string, so a signed-out deep link returns to the same filtered list.
4. **Missing/duplicated document titles.** Added the dashboard title (`Overview · BookEase`), made the marketing home title absolute (it rendered `… Grow Business. · BookEase`), and added `Page not found` to the 404 route.
5. **Mobile drawer accessibility.** The drawer now exposes `role="dialog"`, `aria-modal`, an accessible name, moves focus into the panel on open and restores it to the menu trigger on close; Escape and scroll lock were already present.
6. **Stale phase copy.** Marketing header badge, footer status and landing-page phase label updated from Phases 1/3 to Phase 5; the calendar placeholder now reads Phase 5B (availability/calendar), matching the plan.
7. **Form loading states.** `/appointments/new` and `/appointments/[id]/edit` inherited the list skeleton; both now render a dedicated form skeleton.

**Data hygiene:** the throwaway workspace and its user, the two QA customers and all temporary appointments were deleted, and `npm run db:seed` was re-run. Live state is back to 30 appointments / 16 completed / 9 active customers / Sneha pending; one owner test session remains.

**Known limitations:** services, staff, customers, calendar, analytics, settings, public booking, password reset, unit tests and E2E tests are still future work; overlaps remain business-wide rather than per staff; see §6.

### Session 5 — Requested Phase 4: Appointment Management (2026-12-07)

A complete, tenant-scoped appointment module now replaces the `/appointments` placeholders.

- **List** (`/appointments`): URL-driven search (name, phone, email, reference), date and status filters, newest-first table with customer/service/staff/when/status/price/actions, page-size 20 pagination, responsive mobile cards, and tailored empty states for "no data" vs "no matches".
- **Create** (`/appointments/new`) and **edit** (`/appointments/[id]/edit`): one shared client form for customer name/phone/optional email, service, date, start/end time, price and status. Submitting with the service selected fills duration/price and auto-calculates the end time; every field is validated again on the server with the shared Zod schema, and submitted values survive validation or conflict errors.
- **Data**: the form upserts a tenant `Customer` (matched by phone, then email), stores the service label/duration/price on `AppointmentItem`, and writes `Appointment.startsAt/endsAt/priceCents/currency/status`. No customer or service CRUD modules were added.
- **Conflict safety**: every write runs in `prisma.$transaction` and locks the business row (`SELECT … FOR UPDATE`) before scanning blocking appointments. Overlaps (including service buffers) are rejected with a field-level message naming the existing booking. Cancelled/no-show bookings do not block. The requested rule is business-wide; Phase 5 will refine to per-staff.
- **Status workflow**: create allows `PENDING`/`CONFIRMED`; edit and quick actions offer only transitions allowed by `STATUS_TRANSITIONS`; every change appends an immutable `AppointmentStatusEvent`. Cancelling records `cancelledAt`/`cancelledById` and frees the slot; deleting is permanent and confirmed in a dialog.
- **Roles/tenancy**: OWNER/ADMIN see the whole business calendar; STAFF see only appointments linked to their own `StaffProfile`. A STAFF user opening another staff member's edit URL gets a 404. Tenant identity always comes from the session.
- **UX**: toasts for create/update/status/cancel/delete, `flash` params stripped after display, loading skeleton and dashboard-level error boundary, accessible labels/fields, pending buttons and confirmation dialogs.
- Verified against live MySQL as owner and staff, including create, edit, overlap rejection, status change, cancel, delete, search, date/status filters, pagination and a cross-staff 404. Typecheck, lint and production build pass. Test appointment/customer data was removed and the deterministic seed re-run.

**Not done (by request):** separate customer and service management modules, staff picker, availability/working-hours engine, calendar views, public booking.

### Session 4 — Phase 3: Live dashboard (2026-12-06)

The dashboard is now driven entirely by tenant-scoped MySQL queries. No demo fixtures remain in the application.

- Added `src/features/dashboard/queries.ts` with one `getDashboardData()` call that scopes every query to the session's `businessId` and evaluates "today" and the 30-day revenue window in the business IANA timezone.
- Replaced the demo stat cards, revenue chart, status breakdown, recent table and activity feed with real components:
  - `src/features/dashboard/components/recent-appointments.tsx` (responsive table → cards)
  - `src/features/dashboard/components/upcoming-appointments.tsx`
  - `src/features/dashboard/components/status-summary.tsx`
  - `src/components/charts/revenue-chart.tsx` now accepts real `data` + `currency`.
- Revenue rule: sum of `priceCents` for `COMPLETED` appointments whose `startsAt` falls in the local 30-day window, compared with the preceding 30 days. Integer minor units, formatted in the business currency.
- Deleted `src/lib/demo.ts`; no `DEMO_*` identifiers or "demo data" labels remain under `src/`.
- Added **Settings** to the sidebar as a "Workspace" group item so every module is reachable from navigation.
- Made navigation role-aware: `NavItem.roles` hides Analytics and Settings from STAFF, and staff no longer see dead settings entries in the account menu. Added an accessible name to the dropdown trigger.
- Wired the marketing header's "Sign in" to `/login` and replaced stale demo CTA copy with live-dashboard copy.
- Fixed a redirect loop: `proxy.ts` no longer redirects `/login` and `/register`; those pages already redirect valid sessions server-side. The proxy remains an optimistic cookie-only redirect and is not the authorization boundary.
- Added `await connection()` before session reads on `/login` and `/register` to satisfy Next 16 `cacheComponents`.
- Verified with the seeded owner account, the staff/manager accounts, the mobile drawer at 1000px, and a throwaway empty workspace (then removed). All dashboard routes return 200 with no browser-console errors.
- Ran typecheck, lint and a production build — all pass.

**Not done (still Phase 3):** service management, staff management, working-hours/time-off editors. **Deferred from Phase 2:** password reset, business/account settings, staff membership management.

**Previously:** Session 3 completed the Phase 2 authentication core; Session 2 built the Phase 1 foundation.

---

## 2. Completed Modules

| Module | Status |
|---|---|
| Environment inspection | ✅ |
| Stack selection | ✅ |
| Architecture design | ✅ |
| Folder structure | ✅ |
| Continuity docs | ✅ |
| Database schema plan | ✅ |
| Phased roadmap | ✅ |
| Next.js scaffold + tooling | ✅ Phase 1 |
| Design system primitives | ✅ Phase 1 |
| Application shell + navigation | ✅ Phase 1 |
| Landing page | ✅ Phase 1 |
| Prisma schema + initial migration SQL | ✅ Phase 1 |
| Seed script | ✅ Phase 1 (executed; 3 staff, 6 services, 12 customers, 30 appointments) |
| Health endpoint | ✅ Phase 1 (returns 200 `up` with live DB) |
| Authentication | ✅ Phase 2 core — registration, login, logout, sessions, guards |
| Password reset | ⬜ Phase 2 remainder (deferred) |
| Business / account settings | ⬜ Phase 2 remainder (deferred) |
| Admin dashboard (live data) | ✅ Phase 3 — tenant-scoped totals, today, revenue, trends, status, recent/upcoming |
| Appointment management | ✅ Requested Phase 4 — create, list, search/filter, edit, cancel, delete, status actions, conflict rejection |
| Phase 5 QA & polish | ✅ Session 6 — cross-app tests, 7 targeted fixes, responsive and state review |
| Calendar & scheduling | ⬜ Phase 5B — availability engine and calendar views |
| Service management | ⬜ Phase 3 remainder |
| Staff management | ⬜ Phase 3 remainder |
| Customer management | ⬜ Original Phase 4 (appointments upsert customers meanwhile) |
| Public booking portal | ⬜ Phase 6 |
| Status tracking | ✅ Requested scope — transition guard + immutable status events |
| Analytics & reports | ⬜ Phase 7 |

---

## 3. Files Created / Modified

### Session 2 — root and tooling
| File | Purpose |
|---|---|
| `package.json` | Pinned dependencies, Node ≥22 engine, scripts, `effect` override, `postinstall: prisma generate` |
| `package-lock.json` | Reproducible install lockfile |
| `tsconfig.json` | Strict TypeScript, `@/*` → `./src/*`, generated client excluded |
| `next.config.ts` | Next 16.5 config (cache components/partial prefetching defaults verified) |
| `eslint.config.mjs` | Flat ESLint config with `eslint-config-next` |
| `prisma.config.ts` | Prisma 7 config: schema path, migrations path, seed command, datasource URLs, placeholder URL fallback |
| `prisma/schema.prisma` | Full 15-model schema (validated) |
| `prisma/migrations/20261205000000_init/migration.sql` | Initial migration SQL generated offline via `prisma migrate diff` |
| `prisma/migrations/migration_lock.toml` | Provider lock (`mysql`) |
| `prisma/seed.ts` | Deterministic demo seed (1 business, 3 users, 3 staff, 6 services, 12 customers, ~40 appointments) |
| `.gitignore` | Added `src/generated/`; `.env` already ignored |
| `README.md` | Phase 1 state, setup, manual SQL, verify table, scripts |
| `DEVELOPMENT_PLAN.md` | Phase 1 completion and Phase 2 progress recorded |

### Session 2 — application (`src/`)
| Area | Files |
|---|---|
| Root app | `app/layout.tsx`, `app/globals.css`, `app/favicon.ico`, `app/error.tsx`, `app/global-error.tsx`, `app/not-found.tsx` |
| Marketing | `app/(marketing)/layout.tsx`, `app/(marketing)/page.tsx`, `components/layout/marketing-header.tsx`, `components/layout/marketing-footer.tsx` |
| Dashboard shell | `app/(dashboard)/layout.tsx`, `app/(dashboard)/loading.tsx`, `app/(dashboard)/error.tsx`, `components/layout/dashboard-shell.tsx`, `components/layout/nav.ts` |
| Dashboard overview | `app/(dashboard)/dashboard/page.tsx`, `app/(dashboard)/dashboard/loading.tsx`, `features/dashboard/*` (live data since Phase 3) |
| Placeholder routes | `appointments`, `appointments/new`, `calendar`, `services`, `staff`, `customers`, `analytics`, `settings` + `components/shared/phase-placeholder.tsx` |
| Design preview | `app/design-preview/page.tsx`, `app/design-preview/design-preview.tsx` (404 in production) |
| UI primitives | `components/ui/`: `avatar`, `badge`, `button`, `card`, `checkbox`, `confirm-dialog`, `dropdown-menu`, `empty-state`, `error-state`, `form-field`, `input`, `modal`, `page-header`, `select`, `skeleton`, `spinner`, `stat-card`, `table`, `tabs`, `textarea`, `toast`, `tooltip` |
| Shared | `components/shared/logo.tsx` |
| Server | `src/server/db.ts` (lazy Prisma singleton, adapter-based, refuses `CHANGE_ME`) |
| API | `app/api/health/route.ts` (DB probe; 200 `up` / 503 `degraded`) |
| Lib | `lib/constants.ts` (statuses, transitions, roles, nav roles), `lib/password.ts` (scrypt hash/verify), `lib/utils/cn.ts`, `lib/utils/format.ts`, `lib/utils/logger.ts` |
| Generated | `src/generated/prisma/*` (git-ignored, created by `postinstall`) |

### Session 3 — Phase 2 authentication
| File | Purpose |
|---|---|
| `src/server/auth/password.ts` | Server-only re-export of the scrypt hash/verify helpers |
| `src/server/auth/session.ts` | Opaque 32-byte tokens, SHA-256 token hashing, create/read/revoke, cookie helpers, request metadata, per-request session cache |
| `src/server/auth/guards.ts` | `requireUser()`, `requireRole()`, `getOptionalUser()` — the authoritative server boundary |
| `src/server/auth/rate-limit.ts` | Fixed-window in-process limiter for login and registration |
| `src/features/auth/schemas.ts` | Shared Zod schemas, timezone/currency options and labels |
| `src/features/auth/types.ts` | `AuthFormState` / `AuthField` for `useActionState` forms |
| `src/features/auth/actions.ts` | `registerAction`, `loginAction`, `logoutAction`; tenant creation in a transaction; generic errors; safe `next` handling |
| `src/features/auth/components/login-form.tsx` | Client login form (pending, field errors, alert, demo hint) |
| `src/features/auth/components/register-form.tsx` | Client registration form (business, owner, locale, password rules) |
| `src/app/(auth)/layout.tsx` | Split-screen navy brand panel + white form layout |
| `src/app/(auth)/login/page.tsx` | Server page; redirects signed-in users; request-time session check |
| `src/app/(auth)/register/page.tsx` | Server page; redirects signed-in users; request-time session check |
| `src/proxy.ts` | Next 16 optimistic cookie-only redirects for auth/dashboard routes |
| `src/lib/action-result.ts` | Shared discriminated `ActionResult<T>` type for future actions |

| Modified | Change |
|---|---|
| `src/app/(dashboard)/layout.tsx` | Calls `requireUser()`, awaits `connection()`, sets `instant = false`, passes the real user/business into the shell |
| `src/app/(dashboard)/dashboard/page.tsx` | Uses the session user and business for greeting/header instead of demo constants |
| `src/app/(dashboard)/settings/page.tsx` | Owner/Admin-only guard, request-time render |
| `src/app/(dashboard)/analytics/page.tsx` | Owner/Admin-only guard, request-time render |
| `src/components/layout/dashboard-shell.tsx` | Real user/business/role props, live sign-out action, role label in the sidebar and top bar |
| `prisma/migrations/20261205000000_init/migration.sql` | Re-saved as UTF-8 without BOM so Prisma could apply it (SQL content unchanged) |

### Session 4 — Phase 3 live dashboard
| File | Purpose |
|---|---|
| `src/features/dashboard/queries.ts` | `getDashboardData()` — all totals, today, 30-day/previous revenue, status breakdown, 14-day series, recent and upcoming rows; every query scoped by `businessId` |
| `src/features/dashboard/types.ts` | Client-safe `DashboardData`, `DashboardAppointment`, `RevenuePoint` types |
| `src/features/dashboard/components/recent-appointments.tsx` | Recent bookings: desktop table + mobile card list, empty state, amount/status |
| `src/features/dashboard/components/upcoming-appointments.tsx` | Next pending/confirmed bookings with relative day and time |
| `src/features/dashboard/components/status-summary.tsx` | 30-day status distribution with percentages and accessible bars |
| `src/components/charts/revenue-chart.tsx` | Recharts area chart bound to real completed-revenue series and business currency |
| `src/app/(dashboard)/dashboard/page.tsx` | Request-time dashboard: session, greeting, live KPIs, chart, status, recent/upcoming |

| Modified | Change |
|---|---|
| `src/components/layout/nav.ts` | Added the Settings item under a new "Workspace" group; `NavItem.roles` filters role-restricted items |
| `src/components/layout/dashboard-shell.tsx` | Footer badge "Live data"; role-filtered nav groups; staff-only account menu shows just Sign out |
| `src/components/ui/dropdown-menu.tsx` | Trigger button now exposes the `label` as its accessible name |
| `src/components/layout/marketing-header.tsx` | "Sign in" now links to `/login`; CTAs open `/dashboard`; stale demo toast removed |
| `src/app/(marketing)/page.tsx` | CTA copy updated from demo messaging to live-dashboard messaging |
| `src/proxy.ts` | Removed the `/login` and `/register` redirect; prevents an expired-cookie redirect loop |
| `src/app/(auth)/login/page.tsx` | `await connection()` before the session read |
| `src/app/(auth)/register/page.tsx` | `await connection()` before the session read |
| `src/lib/demo.ts` | Deleted — no demo fixtures remain |

### Session 5 — requested Phase 4 appointment management
| File | Purpose |
|---|---|
| `src/features/appointments/types.ts` | Form field/state types, editable statuses, `INITIAL_APPOINTMENT_FORM_STATE` |
| `src/features/appointments/schemas.ts` | Shared Zod form schema (name, phone, optional email, service, date, times, price, status) + status-update schema |
| `src/features/appointments/access.ts` | Role scope: OWNER/ADMIN view all; STAFF restricted to their `StaffProfile`; `canManageAppointment()` |
| `src/features/appointments/queries.ts` | Tenant-scoped list (search/date/status/pagination), service options, edit record, bookable-staff check |
| `src/features/appointments/domain.ts` | Server-only helpers: rule/conflict errors, form parsing/echo, business-row lock, buffered overlap scan, staff resolution, customer upsert, reference generation |
| `src/features/appointments/actions.ts` | `createAppointmentAction`, `updateAppointmentAction`, `changeAppointmentStatusAction`, `deleteAppointmentAction`; transactions, status events, tenant/role guards, toasts via redirects |
| `src/features/appointments/components/appointment-form.tsx` | Shared create/edit form: uncontrolled fields with server echo, service→price/end-time assist, field errors, pending state |
| `src/features/appointments/components/appointment-row-actions.tsx` | Status quick-select with cancel confirmation, edit link, delete confirmation, toasts, refresh |
| `src/features/appointments/components/appointment-filters.tsx` | GET-form search/date/status filters with result count and clear action |
| `src/features/appointments/components/appointment-pagination.tsx` | Link-based pagination that preserves active filters |
| `src/features/appointments/components/appointments-table.tsx` | Desktop table + mobile cards, status badges, staff/service/when, empty states |
| `src/features/appointments/components/appointment-flash-toast.tsx` | One-off success toast for the `flash=created/updated` query param, then strips the param |
| `src/app/(dashboard)/appointments/page.tsx` | Live list page: session, role scope, parsed filters, header and pagination |
| `src/app/(dashboard)/appointments/new/page.tsx` | Create page with booking guards and timezone-aware defaults |
| `src/app/(dashboard)/appointments/[id]/edit/page.tsx` | Edit page scoped by tenant + role; 404 for missing/foreign appointments |
| `src/app/(dashboard)/appointments/loading.tsx` | Route skeleton for the list |

| Modified | Change |
|---|---|
| `src/features/appointments/queries.ts` | Added `hasBookableStaff()` so the create page can explain a missing staff profile before showing the form |

### Session 6 — Phase 5 test & polish
| File | Purpose |
|---|---|
| `src/features/appointments/components/appointment-form-skeleton.tsx` | Shared loading shell for the appointment create/edit forms |
| `src/app/(dashboard)/appointments/new/loading.tsx` | Form-specific skeleton for the create route |
| `src/app/(dashboard)/appointments/[id]/edit/loading.tsx` | Form-specific skeleton for the edit route |

| Modified | Change |
|---|---|
| `src/features/appointments/components/appointment-form.tsx` | Submit through `onSubmit` + `startTransition` so React 19 cannot reset the form; service/status controlled |
| `src/features/auth/components/register-form.tsx` | Same transition submit pattern; timezone/currency controlled |
| `src/features/appointments/queries.ts` | Tokenised full-name search across customer name, email, phone and reference; punctuation-normalised phone match |
| `src/proxy.ts` | Login `next` parameter now preserves the query string |
| `src/app/(dashboard)/dashboard/page.tsx` | Added `metadata.title = "Overview"` |
| `src/app/not-found.tsx` | Added `metadata.title = "Page not found"` |
| `src/app/(marketing)/layout.tsx` | Home title set as `absolute` so the template does not duplicate the brand name |
| `src/app/(marketing)/page.tsx` | Phase label updated to Phase 5 |
| `src/components/layout/marketing-header.tsx` | Phase badge updated to Phase 5 |
| `src/components/layout/marketing-footer.tsx` | Current-state copy and roadmap labels updated |
| `src/components/layout/dashboard-shell.tsx` | Mobile drawer: dialog semantics, focus in on open, focus restore on close |
| `src/components/shared/phase-placeholder.tsx` | Optional `phaseLabel` for suffixed phases (e.g. 5B) |
| `src/app/(dashboard)/calendar/page.tsx` | Placeholder labelled Phase 5B |

---

## 4. Database Status

| Item | Status |
|---|---|
| MySQL Server | ✅ Installed, version **9.6.0** |
| Windows service | ✅ `MySQL96` — Running / Automatic |
| Host / port | `localhost:3306` |
| MySQL Workbench | ✅ Installed (8.0 CE) |
| `bookease` database | ✅ Created |
| App DB user `bookease` | ✅ Created, least-privilege grants on `bookease` |
| Prisma schema | ✅ `prisma/schema.prisma` validates |
| Initial migration `20261205000000_init` | ✅ Applied successfully |
| Seed data | ✅ Executed — 1 business, 3 users, 3 staff, 6 services, 12 customers, 30 appointments (re-run 2026-12-07 after Phase 5 testing to restore the deterministic baseline) |
| `.env` | ✅ Local credentials configured; git-ignored, never printed |
| `/api/health` | ✅ `200 { status: "ok", db: "up" }` |

The earlier blocker **B-01 is resolved**. Migration and seed are repeatable: `npm run db:migrate` then `npm run db:seed`. The seed rebuilds only the demo business's appointments and leaves other workspaces untouched.

---

## 5. Environment

| Tool | Version | Path / notes |
|---|---|---|
| OS | Windows 10/11 | PowerShell 5.1 |
| Project root | repository root | Local checkout path; no absolute path is recorded here |
| Node.js | **26.14.0 LTS** | on `PATH` (installer default) |
| npm | **11.21.3** | bundled with Node.js |
| Git | **2.56.1** | on `PATH` (installer default) |
| Next.js | **16.5.0** | App Router, Turbopack |
| React | **19.3.1** | |
| Tailwind CSS | **4.3.5** | via `@tailwindcss/turbopack` |
| Prisma | **7.10.1** | `@prisma/adapter-mariadb` driver adapter |
| MySQL | **9.6.0** | client on `PATH` (installer default) |

### PATH refresh (new session)
```powershell
$env:Path = [System.Environment]::GetEnvironmentVariable("Path","Machine") + ";" + [System.Environment]::GetEnvironmentVariable("Path","User")
node --version
npm --version
```

---

## 6. Known Bugs / Issues

| # | Severity | Issue | Workaround / next step |
|---|---|---|---|
| B-01 | ✅ Resolved | MySQL `bookease` database/user not provisioned | Resolved: database and least-privilege user created; migration applied; seed executed; `/api/health` is green. |
| B-02 | Low | `node`/`git` unavailable in terminals opened before installation | Open a new terminal or refresh `PATH` (command above). |
| B-03 | Low | Local Git identity may still be a placeholder | Set `git config user.name` / `user.email` before the next commit. |
| B-04 | ✅ Resolved | A cloud-synced (OneDrive) checkout caused file locks during development | Moved to a plain local folder; the repository no longer records any absolute checkout path. |
| B-05 | Info | Next.js 16 with `cacheComponents` forbids `export const runtime`; request-time APIs such as `new Date()` / `Date.now()` cannot run during a prerender pass, even with `instant = false` | Resolved: dashboard layout, guard-using pages and the auth pages `await connection()` before session reads; routes remain dynamic (`ƒ`). Follow this pattern for every new auth-gated page. |
| B-06 | Info | `npm audit` reports 3 high advisories in Prisma's transitive `effect` dependency | Mitigated with `"overrides": { "effect": "3.22.6" }`; re-check when Prisma ships a patched release. |
| B-07 | Info | Seed deletes and rebuilds demo appointments on every run | Intentional for determinism; only affects the demo business `seed_biz_lumen_studio`. |
| B-08 | Low | Auth rate limiting is in-process and per-instance | Acceptable for local/single-instance use; move to Redis/MySQL before scaling horizontally. Reset on restart is expected. |
| B-09 | Info | Seed currently creates 30 appointments, not the ~40 described in older docs | Docs updated; adjust the seeder only if a denser demo calendar is wanted. |
| B-10 | ✅ Resolved | Stale session cookie caused `ERR_TOO_MANY_REDIRECTS`: proxy sent `/login` → `/dashboard` while `requireUser()` sent `/dashboard` → `/login` | Resolved: `proxy.ts` only redirects protected routes when the cookie is missing; `/login` and `/register` decide server-side, so an invalid session renders the form instead of looping. |
| B-11 | Info | Appointment overlap is rejected business-wide, not per staff member | Deliberate: the requested rule is "prevent overlapping appointments for the same business". The transactional business-row lock also serializes concurrent writes. Phase 5B will move to per-staff conflicts with working hours/time off. |
| B-12 | Info | Appointments auto-assign a staff member; there is no staff picker yet | OWNER/ADMIN use their own linked staff profile, else the first active profile; STAFF always use their own. A staff/service picker arrives with staff management and the calendar. |
| B-13 | Info | The form selects from existing active services only; services/customers are not editable here | Requested scope forbids separate customer/service modules. Appointments upsert customers automatically; unmatched service names fall back to a free-text label in `AppointmentItem`. |
| B-14 | ✅ Resolved | React 19 reset `action`-prop forms after each submit, so service/status/timezone/currency selects jumped back to their first option after validation or conflict errors | Forms now dispatch the action from `onSubmit` inside `startTransition`; the affected selects are controlled. Re-tested with an invalid end time and a conflict. |
| B-15 | ✅ Resolved | Searching a full customer name (`q=Sneha Menon`) returned no rows because first/last names were matched separately | Tokenised AND search across first name, last name, email, phone and reference, plus a digits-only phone fallback. |
| B-16 | ✅ Resolved | `proxy.ts` dropped the query string when building `/login?next=…`, losing filters after signing in | `next` now contains pathname + search; verified the filtered appointments URL round-trips through login. |
| B-17 | ✅ Resolved | Dashboard and 404 pages had no own title; the marketing home title duplicated `· BookEase` | Added titles for Overview and Page not found; marketing title uses `absolute`. |
| B-18 | ✅ Resolved | The mobile drawer opened without dialog semantics or focus movement | Added `role="dialog"`, `aria-modal`, accessible name, focus-in on open and focus restore to the trigger on close. |
| B-19 | ✅ Resolved | Marketing header/footer and the landing page still advertised Phase 1/3; the calendar placeholder claimed Phase 5 | Copy updated to Phase 5; the calendar placeholder is now Phase 5B, consistent with the plan. |
| B-20 | Info | No unit or E2E suite runs yet in this phase | Phase 5 here was a manual/browser QA pass; Vitest and Playwright remain scheduled by the plan. `npm run test` is documented but not yet implemented. |
| B-21 | Info | The available browser viewport was 582 CSS px, so desktop layouts were checked in a temporary 1440px same-origin iframe harness (deleted afterwards) | Mobile verified at the real 582px viewport; a native 1440px browser pass is still worth doing before release. |

No runtime application errors were observed in the browser console on `/`, `/dashboard`, `/login` or any protected module route. A stale-cookie `/dashboard` visit now lands on the sign-in form.

---

## 7. Tests

### Phase 5 test & polish — verified 2026-12-07

| Check | Result |
|---|---|
| `npm run typecheck` | ✅ Pass |
| `npm run lint` | ✅ Pass (0 errors, 0 warnings) |
| `npm run build` | ✅ Pass — 18 routes; form routes now have dedicated skeletons |
| `GET /api/health` | ✅ 200 `{ status: "ok", db: "up" }` |
| Logout | ✅ Session revoked, cookie cleared, `/login` shown; protected routes redirect again |
| Invalid login | ✅ `Invalid email or password.`; email preserved; password cleared; no account enumeration |
| Empty login | ✅ Field errors for email and password; stays on `/login` |
| Registration validation | ✅ Empty submit returned field errors and preserved business/timezone (Asia/Dubai)/currency (AED) |
| Registration + isolation | ✅ New "QA Tenant Clinic" workspace created its own dashboard, zero appointments/customers/revenue and an empty-service booking guard; seed data never visible |
| Owner dashboard | ✅ 30 appointments, 16 completed, 1 today/pending, 9 active customers, ₹27,400 vs ₹14,400 (+90.3%), status mix and recent/upcoming lists reconcile with MySQL |
| Appointment create | ✅ Created a booking with auto price/end time and a `flash=created` redirect; count incremented |
| Form validation preservation | ✅ Invalid end time kept service (Hair Colour, ₹4,500), status Confirmed, date, start time and customer fields after the error |
| Overlap rejection | ✅ Edit to an occupied slot returned a conflict naming Sneha Menon, Hair Colour and 9:30–11:30; no write occurred |
| Edit | ✅ Service, times, price and status all persisted and rendered on the list |
| Status actions | ✅ Pending → Confirmed → Cancelled with confirmation dialog and toasts; each change wrote a status event |
| Delete | ✅ Confirmation dialog removed the booking permanently and showed the filtered empty state |
| Full-name search | ✅ `q=QA Smoke Customer` → 1; `q=Sneha Menon` → 3 rows (was 0 before the fix) |
| Date/status filters | ✅ `date=2026-12-22` → 1; `status=PENDING` → 4; combined → 1; GET-form submit produced the same URL state |
| Pagination | ✅ `?page=2` → "Showing 21–30 of 30", 10 mobile cards |
| STAFF scope | ✅ 13 own bookings, only Aarav Mehta rows; foreign edit URL 404; can create/delete own booking |
| STAFF navigation | ✅ Sidebar hides Analytics/Settings; both URLs redirect to `/dashboard` |
| ADMIN access | ✅ Full nav, all 30 bookings, Analytics/Settings placeholders reachable |
| Deep-link round trip | ✅ `/appointments?q=Sneha&status=PENDING` → login with encoded `next` → same URL after sign-in |
| 404 | ✅ Custom page with "Go to dashboard"/"Back home" and `Page not found · BookEase` |
| Mobile (582px) | ✅ Table hidden, 20 cards rendered, filters stacked, no horizontal overflow, drawer 280px with focus in/restore |
| Desktop (1440px harness) | ✅ Sidebar, top bar, 4-up KPIs, charts, table, upcoming list and the two-column appointment form |
| Browser console | ✅ No application errors in any tested flow |
| Data cleanup | ✅ QA business/user, both QA customers and temp appointments deleted; seed re-run restored 30/16/9 and Sneha pending |

### Requested Phase 4 appointment management — verified 2026-12-07

| Check | Result |
|---|---|
| `npm run typecheck` | ✅ Pass |
| `npm run lint` | ✅ Pass (0 errors, 0 warnings) |
| `npm run build` | ✅ Pass — `/appointments` dynamic, `/appointments/[id]/edit` partial-prerender shell, `/appointments/new` dynamic |
| Owner list | ✅ 30 seeded bookings, newest first, all staff visible; responsive card layout verified visually |
| Staff scope | ✅ `stylist@bookease.dev` sees only their 13 bookings; `/appointments/seed_appt_025/edit` (another staff member's booking) returns the 404 page |
| Create | ✅ Booked "Test Customer" for today 10:00–10:30 with auto-filled service price; redirected with a success toast; count incremented |
| Validation | ✅ Empty name/phone submission showed server field errors while the form kept its service, date, time and price |
| Overlap rejection | ✅ A second booking at the same time was rejected with a conflict message naming the existing customer, service and time; no row was created |
| Edit | ✅ Changed the appointment to Head Massage, 12:00–12:30, price 700, status Confirmed; list reflected every change |
| Status actions | ✅ Pending → Confirmed; Confirmed → Completed from the row selector; success toast and badge updated; terminal states expose no invalid transitions |
| Cancel | ✅ Confirmed cancel dialog marked Sneha's booking Cancelled and freed the slot |
| Delete | ✅ Confirmed delete removed the test appointment permanently; filtered empty state then shown |
| Search/filter | ✅ `q=Test` returned one row; `date=2026-12-23` returned one row; `status=CANCELLED` returned one row |
| Pagination | ✅ `?page=2` rendered the older half of 30 bookings with correct "Showing 21–30" range |
| Browser console | ✅ No errors during any appointment flow |
| Data cleanup | ✅ Test appointment deleted, test customer removed via SQL, `npm run db:seed` re-run to restore deterministic demo bookings |

### Phase 3 live dashboard — verified 2026-12-06

| Check | Result |
|---|---|
| `npm run typecheck` | ✅ Pass |
| `npm run lint` | ✅ Pass (0 errors, 0 warnings) |
| `npm run build` | ✅ Pass — 17 routes; `/dashboard` and all protected routes dynamic (`ƒ`) |
| Seeded owner dashboard | ✅ 30 total appointments, 0 today, 9 active customers, ₹27,400 revenue/30 days, 16 completed; all figures from MySQL |
| Revenue trend | ✅ 14 daily points rendered from completed appointments; tooltip currency matches `INR` |
| Status summary | ✅ 30-day counts (1 pending, 0 confirmed, 10 completed, 1 cancelled, 1 no-show) reconcile with seeded data |
| Recent appointments | ✅ 8 rows, newest first, statuses/amounts correct; mobile card list at 1000px |
| Upcoming appointments | ✅ Only `PENDING`/`CONFIRMED` with `startsAt >= now`, ordered ascending |
| Empty workspace | ✅ Throwaway workspace showed zeros, "Nothing scheduled today", empty table/upcoming states and "No appointments in the last 30 days yet"; test business/user deleted after |
| Stale session cookie | ✅ `/dashboard` → `/login` form (no redirect loop; console clean) |
| Sidebar navigation | ✅ All 9 module links resolve with the active item marked; Settings now reachable from the sidebar |
| Staff navigation | ✅ `stylist@bookease.dev` sees Dashboard/Appointments/Calendar/Services/Staff/Customers only; account menu shows just Sign out; `/settings` and `/analytics` redirect to `/dashboard` |
| Role guard | ✅ Staff/manager routes unchanged from Phase 2; settings still OWNER/ADMIN only |
| Browser console | ✅ No errors on `/dashboard`, `/login` or `/` |

### Phase 2 authentication — verified 2026-12-06

| Check | Result |
|---|---|
| `npm run typecheck` | ✅ Pass |
| `npm run lint` | ✅ Pass (0 errors, 0 warnings) |
| `npm run build` | ✅ Pass — 17 routes generated; dashboard/auth routes dynamic (`ƒ`) |
| `GET /api/health` | ✅ 200 `{ status: "ok", db: "up" }` |
| Unauthenticated `/dashboard` | ✅ Redirected to `/login?next=%2Fdashboard` |
| Unauthenticated `/settings` | ✅ Redirected to `/login?next=%2Fsettings` |
| Login with seeded owner | ✅ Reaches `/dashboard`; greeting and shell use the real user/business |
| Wrong password | ✅ `Invalid email or password.`; email value preserved; no account enumeration |
| Logout | ✅ Session revoked, cookie cleared, redirected to `/login`; protected route then redirects again |
| Registration | ✅ New business + owner + membership + staff profile + default hours created; auto-login → dashboard |
| Registration validation | ✅ Short password and password mismatch render server-side field errors and keep entered values |
| Duplicate email | ✅ `An account with this email already exists.`; values preserved |
| New account re-login | ✅ Registered test account could sign in after logout (then test data was removed) |
| Role guard | ✅ `stylist@bookease.dev` redirected from `/settings` to `/dashboard` |
| Session persistence | ✅ Session survived a dev-server restart (database-backed) |
| Browser console | ✅ No errors on `/dashboard`, `/analytics`, `/appointments`, `/calendar`, `/services`, `/staff`, `/customers`, `/settings` |

### Phase 1 regression

| Check | Result |
|---|---|
| `GET /` | ✅ 200, landing page |
| `GET /design-preview` | ✅ 200 (dev only) |
| `GET /nope` | ✅ 404 via custom not-found |
| Mobile navigation drawer | ✅ Opens at <1024px |
| Migration apply / seed | ✅ Both executed successfully |
| `npm audit --omit=dev` | ✅ 0 vulnerabilities (after the `effect` override) |
| Vitest unit tests | N/A — from Phase 5 |

---

## 8. Exact Next Development Task

**Phase 3 remainder — service & staff management** (the live dashboard, the requested appointment module and the Phase 5 QA pass are complete):

The appointment module intentionally auto-assigns staff and lists existing services. Service and staff management are the next dependency, after which the appointment form can gain real staff/service pickers and the Phase 5B calendar can begin.

1. **Services:** list with search/filter/sort/pagination; create/edit form (name, description, duration 5–480, price ≥ 0, buffers, color, active); category CRUD with ordering; archive instead of delete when appointments reference the service; per-service staff assignment.
2. **Staff:** list + detail pages; create/edit profile (name, title, bio, email, phone, color, active); service assignment; weekly working-hours editor per weekday with multiple intervals; time-off/exception editor; validate `end > start` and reject overlaps.
3. Keep every query and action scoped by `session.business.id`; run mutations in `prisma.$transaction`; enforce OWNER/ADMIN on writes and STAFF read-only on their own record.
4. Add server-side Zod schemas, field-level errors, loading/empty/error states and toasts for destructive actions.
5. Re-run typecheck, lint, build and the browser acceptance flow; update `PROJECT_STATUS.md` and `DEVELOPMENT_PLAN.md`.

**Acceptance:** create a service and a staff member, assign services and hours; archive rules hold; search/filter/sort work; typecheck/lint/build pass; the appointment module keeps working against the new services.

**Deferred:** the original Phase 4 customer CRM, Phase 5B availability/calendar engine, Phase 2 password reset and business/account settings remain outstanding; pick them up in plan order or when the user reprioritises.

---

## 9. Application Startup Commands

```powershell
cd "path\to\bookease"

# First time only
npm install                     # runs prisma generate
npm run db:migrate              # apply migrations (already applied for the demo database)
npm run db:seed                 # deterministic demo data
npm run db:generate             # Prisma 7: regenerate the client after schema changes

# Daily
npm run dev                     # http://localhost:3000

# Quality gates
npm run typecheck
npm run lint
npm run build
```

Health check: `GET http://localhost:3000/api/health` → `{ "status": "ok", "db": "up" }`.

Demo accounts (local seed only): `owner@bookease.dev`, `manager@bookease.dev`, `stylist@bookease.dev` — password `Demo1234!`.

---

## 10. Decisions Log

| Date | Decision | Reason |
|---|---|---|
| 2026-12-05 | Next.js App Router + TypeScript | Server components/actions, one deployable, strong typing |
| 2026-12-05 | MySQL 9.6 + Prisma | Already installed, production-grade, typed migrations |
| 2026-12-05 | Custom DB-backed opaque sessions | Control, no vendor lock-in, secure httpOnly cookies; no JWT |
| 2026-12-05 | `scrypt` password hashing (Node built-in) | Avoids an extra native dependency, memory-hard |
| 2026-12-05 | Tailwind + bespoke primitives | Premium, non-template UI without a heavy component kit |
| 2026-12-05 | UTC storage + IANA business timezone | Correct across DST and remote users |
| 2026-12-05 | Transaction + staff row lock for overlap prevention | MySQL cannot express range-exclusion constraints |
| 2026-12-05 | npm | Zero additional tooling on fresh Windows |
| 2026-12-05 | Next.js **16.5.0** / React **19.3.1** / Tailwind **4.3.5** pinned | Latest stable at scaffold time; reproducible installs |
| 2026-12-05 | Prisma **7.10.1**, not the Prisma 8 RC | Stable line; avoids release-candidate risk in a foundation phase |
| 2026-12-05 | `@prisma/adapter-mariadb` driver adapter, generated client in `src/generated/prisma` | Prisma 7 default architecture; `mysql://` URLs are rewritten internally |
| 2026-12-05 | `type: "module"` in `package.json` | Prisma 7 ESM requirement |
| 2026-12-05 | `clsx` + `tailwind-merge` for `cn()` | ~1KB, removes conditional-class duplication; would otherwise be hand-written |
| 2026-12-05 | Native `<dialog>` for modal/confirm | Focus trap, Esc and inert background without a dependency |
| 2026-12-05 | `server-only` package | Enforces the server/client boundary on `src/server/db.ts` |
| 2026-12-05 | Demo fixtures in `src/lib/demo.ts` (removed in Phase 3) | Kept the Phase 1 shell honest before real queries; superseded by tenant-scoped dashboard queries |
| 2026-12-05 | Migration SQL generated offline with `prisma migrate diff` | DB unavailable during the session; SQL is committed and ready to apply |
| 2026-12-05 | `effect` npm override **3.22.6** | Closes the ReDoS advisory in Prisma's transitive dependency |
| 2026-12-06 | Next 16 `proxy.ts` for optimistic redirects, guards for authorization | Matches the framework's current convention; proxy never touches the DB and is not the security boundary |
| 2026-12-06 | SHA-256 token hashes stored, never the raw session token | A database leak cannot be replayed directly; cookie remains httpOnly/sameSite/secure |
| 2026-12-06 | Client IP + email keyed in-process rate limiter for auth | Prevents trivial password spraying locally; replace with a shared store before multi-instance deployment |
| 2026-12-06 | Registration creates Business + User + OWNER membership + staff profile + Mon–Sat default hours in one transaction | A new workspace is immediately usable and bookable; rollback keeps tenant data consistent |
| 2026-12-06 | `instant = false` **and** `await connection()` on auth-gated routes | Next 16 cache components rejects clock reads in a prerender pass even when instant is disabled; `connection()` is the documented request-time opt-in |
| 2026-12-06 | Password reset and settings deferred to the next Phase 2 session | Keeps the core auth change reviewable and tested; schema already has `PasswordResetToken` |
| 2026-12-06 | Dashboard queries live in `src/features/dashboard/queries.ts` and derive `businessId` from the session | Matches the feature-sliced boundary; tenant identity never comes from a URL or client input |
| 2026-12-06 | Revenue = sum of `COMPLETED` appointment `priceCents` in the business-local 30-day window | Deterministic, avoids payments work, matches the seeded data model; integer minor units only |
| 2026-12-06 | "Today" and chart buckets computed in the business timezone with `date-fns-tz` | Stored instants remain UTC; day boundaries must follow the tenant's local day |
| 2026-12-06 | Proxy redirects protected routes only; `/login` and `/register` self-redirect valid sessions | The proxy cannot validate a session against the DB; duplicated redirects caused a stale-cookie loop |
| 2026-12-06 | Settings exposed as a "Workspace" sidebar group | Every module is reachable from primary navigation, not only the account menu |
| 2026-12-06 | Nav items declare optional `roles`; STAFF sees only permitted modules | Visible links should not bounce off server guards; server-side role checks remain authoritative |
| 2026-12-07 | Appointment module delivered as the user's "Phase 4", ahead of the plan's customer CRM | Explicit user priority; the existing `Customer`/`Service`/`AppointmentItem` models cover the required fields without new modules |
| 2026-12-07 | Overlap rule is business-wide inside a transaction that locks the business row | The requested invariant is "same business", not per staff; the lock serializes concurrent writes and MySQL has no range-exclusion constraint |
| 2026-12-07 | Customer details upserted by phone then email; service label/duration/price snapshotted on `AppointmentItem` | Keeps contact data on the existing `Customer` model and preserves the historical price even if a service later changes |
| 2026-12-07 | Staff auto-assigned (own profile for STAFF, first active profile otherwise) | A staff picker is out of scope until staff management exists; every appointment still needs a valid `staffId` |
| 2026-12-07 | URL search params drive list search/date/status/page; forms are uncontrolled with server-echoed values | Shareable/back-button-friendly list state per project rules; avoids client-side state waterfalls and preserves input after errors |
| 2026-12-07 | Status changes exposed only through `STATUS_TRANSITIONS`, with an immutable event per change | One source of truth for the workflow, reused by edit and quick actions, and a complete audit trail |
| 2026-12-07 | Appointment/registration forms dispatch actions from `onSubmit` inside `startTransition` | React 19 auto-resets `action`-prop forms, which silently reverted uncontrolled selects after validation/conflict errors; the transition keeps `useActionState` pending behaviour |
| 2026-12-07 | Search tokenises the query and requires every token to match a customer field | First/last names are separate columns, so a full-name search otherwise fails; capped at 5 tokens to keep the query bounded |
| 2026-12-07 | Login `next` preserves pathname + query string | List state lives in the URL; dropping filters on re-authentication breaks shareable/back-button behaviour |
| 2026-12-07 | Mobile drawer uses `role="dialog"`/`aria-modal` with focus move and restore, not a hand-rolled trap | The panel is a modal surface; focus management is required for keyboard/screen-reader use, while Escape and scroll lock were already correct |
| 2026-12-07 | Business-wide conflict rule retained through Phase 5; per-staff conflicts stay in Phase 5B | The requested invariant and concurrency lock still pass every test; changing the rule belongs with the availability engine |
| 2026-12-05 | Defer email/SMS, payments, recurring bookings | Keep v1 focused and deliverable |

---

## 11. Handover / Continuation Prompt

Copy this into the next session:

```text
Continue the BookEase project. Read AGENTS.md, DEVELOPMENT_PLAN.md and PROJECT_STATUS.md first, then inspect the existing files. Phase 1, the core of Phase 2, the Phase 3 live dashboard, the requested Phase 4 Appointment Management module and the Phase 5 test-and-polish pass are complete. The MySQL database is provisioned, migrated, seeded and was re-seeded on 2026-12-07. Registration, login, logout, scrypt hashing, opaque database-backed sessions and server guards work. /appointments supports tenant-scoped list/search (including full names)/date/status filters and pagination, create/edit with a shared validated form, customer upsert, service snapshotting, business-wide transactional overlap rejection, status transitions with audit events, cancel and delete confirmations, toasts and STAFF-only visibility of their own bookings. Mobile and desktop layouts, RBAC, empty/loading/error states and metadata were verified; forms submit via startTransition so React 19 cannot reset them, proxies preserve query strings in next, and the drawer has dialog semantics. Typecheck, lint and build pass (18 routes), and /api/health returns { status: "ok", db: "up" }. Continue with Phase 3 service and staff management (list/detail/edit, categories, staff-service assignment, weekly hours and time-off validation), all scoped by session.business.id; then add real staff/service pickers to the appointment form and move on to the Phase 5B availability engine and calendar. Keep the auth boundary in requireUser()/requireRole(), await connection() before session reads on auth-gated pages, and never trust a client-supplied businessId. Deferred items: original Phase 4 customer CRM, Phase 2 password reset, business/account settings, public booking, Vitest/Playwright suites. End the session by updating PROJECT_STATUS.md and DEVELOPMENT_PLAN.md.
```

**Session end state:** Phase 5 test-and-polish pass saved on disk and verified against live MySQL with owner, admin and staff accounts; seven targeted fixes shipped; test workspace, customers and appointments removed and the deterministic seed re-run; typecheck/lint/build green; no secrets committed; service/staff management, customer CRM, calendar, analytics and public booking remain.
