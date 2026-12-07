# BookEase — Database Schema Plan

> **Status:** plan approved in Phase 0 · implemented as `prisma/schema.prisma` in Phase 1.
> Engine: MySQL 9.6, charset `utf8mb4`, collation `utf8mb4_unicode_ci`, storage InnoDB.
> All timestamps are UTC `DATETIME(3)` unless marked *local*. Money is integer minor units.

---

## 1. Conventions

| Rule | Detail |
|---|---|
| Primary keys | `cuid()` string, `VARCHAR(32)` |
| Tenant key | `businessId` on every tenant-owned table, first column of tenant indexes |
| Timestamps | `createdAt`, `updatedAt` (`DATETIME(3)`) |
| Soft delete | `deletedAt` only on Service, StaffProfile, Customer |
| Public identifiers | `Business.slug` (unique), `Appointment.reference` (unique), appointment manage token hash |
| Enums | Stored as Prisma enums → MySQL `ENUM` |
| Money | `priceCents INT` + `currency CHAR(3)` snapshot |
| Time | UTC `DateTime`; business `timezone` IANA string |
| Referential actions | `Restrict` by default for financial/history tables; `Cascade` only for owned child rows |
| Naming | camelCase fields → snake_case tables via Prisma `@@map` (optional but preferred) |

---

## 2. Entity Relationship Diagram

```mermaid
erDiagram
    BUSINESS ||--o{ MEMBERSHIP : "has team"
    USER ||--o{ MEMBERSHIP : "belongs via"
    USER ||--o{ SESSION : "authenticates"
    USER ||--o{ PASSWORD_RESET_TOKEN : "requests"

    BUSINESS ||--o{ SERVICE_CATEGORY : groups
    SERVICE_CATEGORY ||--o{ SERVICE : contains
    BUSINESS ||--o{ SERVICE : offers

    BUSINESS ||--o{ STAFF_PROFILE : employs
    USER |o--o| STAFF_PROFILE : "optional login"
    STAFF_PROFILE ||--o{ STAFF_SERVICE : provides
    SERVICE ||--o{ STAFF_SERVICE : "assigned to"
    STAFF_PROFILE ||--o{ WORKING_HOURS : "weekly schedule"
    STAFF_PROFILE ||--o{ TIME_OFF : blocks

    BUSINESS ||--o{ CUSTOMER : owns
    CUSTOMER ||--o{ APPOINTMENT : books
    STAFF_PROFILE ||--o{ APPOINTMENT : handles
    APPOINTMENT ||--o{ APPOINTMENT_ITEM : includes
    SERVICE |o--o{ APPOINTMENT_ITEM : "snapshot of"
    APPOINTMENT ||--o{ APPOINTMENT_STATUS_EVENT : history
    USER |o--o{ APPOINTMENT_STATUS_EVENT : "changed by"
```

---

## 3. Enums

```text
Role                    OWNER | ADMIN | STAFF
AppointmentStatus       PENDING | CONFIRMED | COMPLETED | CANCELLED | NO_SHOW
AppointmentSource       DASHBOARD | PUBLIC
TimeOffType             VACATION | SICK | PERSONAL | OTHER
```

Blocking statuses (conflict engine): `PENDING, CONFIRMED, COMPLETED`.
Terminal statuses: `COMPLETED, CANCELLED, NO_SHOW`.

---

## 4. Tables

### 4.1 `Business` (tenant root)

| Column | Type | Constraints / default | Notes |
|---|---|---|---|
| id | VARCHAR(32) | PK | cuid |
| name | VARCHAR(120) | NOT NULL | display name |
| slug | VARCHAR(80) | NOT NULL, UNIQUE | public URL `/book/<slug>` |
| description | TEXT | NULL | public bio |
| email | VARCHAR(255) | NULL | contact |
| phone | VARCHAR(30) | NULL | contact |
| website | VARCHAR(255) | NULL | |
| addressLine1 | VARCHAR(160) | NULL | |
| addressLine2 | VARCHAR(160) | NULL | |
| city | VARCHAR(80) | NULL | |
| state | VARCHAR(80) | NULL | |
| postalCode | VARCHAR(20) | NULL | |
| country | VARCHAR(80) | NULL | |
| timezone | VARCHAR(64) | NOT NULL, default `Asia/Kolkata` | IANA |
| currency | CHAR(3) | NOT NULL, default `INR` | ISO-4217 |
| logoUrl | VARCHAR(500) | NULL | external URL in v1 |
| isPublished | BOOLEAN | NOT NULL, default false | public portal enabled |
| slotIntervalMinutes | INT | NOT NULL, default 15 | 5–60 |
| minLeadTimeMinutes | INT | NOT NULL, default 60 | 0–10080 |
| maxAdvanceDays | INT | NOT NULL, default 60 | 1–365 |
| cancelCutoffHours | INT | NOT NULL, default 12 | public cancellation policy |
| createdAt / updatedAt | DATETIME(3) | NOT NULL | |

Indexes: `UNIQUE(slug)`.

---

### 4.2 `User`

| Column | Type | Constraints / default | Notes |
|---|---|---|---|
| id | VARCHAR(32) | PK | |
| name | VARCHAR(120) | NOT NULL | |
| email | VARCHAR(255) | NOT NULL, UNIQUE | stored lowercase |
| passwordHash | VARCHAR(255) | NOT NULL | scrypt encoded string |
| imageUrl | VARCHAR(500) | NULL | |
| lastLoginAt | DATETIME(3) | NULL | |
| createdAt / updatedAt | DATETIME(3) | NOT NULL | |

No tenant columns: a user may join multiple businesses.

---

### 4.3 `Membership`

| Column | Type | Constraints / default |
|---|---|---|
| id | VARCHAR(32) | PK |
| userId | VARCHAR(32) | FK → User, CASCADE |
| businessId | VARCHAR(32) | FK → Business, CASCADE |
| role | ENUM(Role) | NOT NULL, default STAFF |
| isActive | BOOLEAN | NOT NULL, default true |
| createdAt / updatedAt | DATETIME(3) | NOT NULL |

Constraints: `UNIQUE(userId, businessId)`, `INDEX(businessId, role)`, `INDEX(userId)`.

---

### 4.4 `Session`

| Column | Type | Constraints / default |
|---|---|---|
| id | VARCHAR(32) | PK |
| tokenHash | VARCHAR(64) | NOT NULL, UNIQUE (SHA-256 hex) |
| userId | VARCHAR(32) | FK → User, CASCADE |
| activeBusinessId | VARCHAR(32) | NULL, FK → Business, SET NULL |
| expiresAt | DATETIME(3) | NOT NULL |
| lastUsedAt | DATETIME(3) | NOT NULL |
| revokedAt | DATETIME(3) | NULL |
| ipHash | VARCHAR(64) | NULL (privacy-preserving) |
| userAgent | VARCHAR(255) | NULL |
| createdAt | DATETIME(3) | NOT NULL |

Indexes: `INDEX(userId)`, `INDEX(expiresAt)`, `INDEX(activeBusinessId)`.

---

### 4.5 `PasswordResetToken`

| Column | Type | Constraints / default |
|---|---|---|
| id | VARCHAR(32) | PK |
| tokenHash | VARCHAR(64) | NOT NULL, UNIQUE |
| userId | VARCHAR(32) | FK → User, CASCADE |
| expiresAt | DATETIME(3) | NOT NULL |
| usedAt | DATETIME(3) | NULL |
| createdAt | DATETIME(3) | NOT NULL |

Indexes: `INDEX(userId, expiresAt)`.

---

### 4.6 `ServiceCategory`

| Column | Type | Constraints / default |
|---|---|---|
| id | VARCHAR(32) | PK |
| businessId | VARCHAR(32) | FK → Business, CASCADE |
| name | VARCHAR(80) | NOT NULL |
| description | VARCHAR(255) | NULL |
| sortOrder | INT | NOT NULL, default 0 |
| createdAt / updatedAt | DATETIME(3) | NOT NULL |

Constraints: `UNIQUE(businessId, name)`, `INDEX(businessId, sortOrder)`.

---

### 4.7 `Service`

| Column | Type | Constraints / default |
|---|---|---|
| id | VARCHAR(32) | PK |
| businessId | VARCHAR(32) | FK → Business, CASCADE |
| categoryId | VARCHAR(32) | NULL, FK → ServiceCategory, SET NULL |
| name | VARCHAR(120) | NOT NULL |
| description | TEXT | NULL |
| durationMinutes | INT | NOT NULL | 5–480 |
| bufferBeforeMinutes | INT | NOT NULL, default 0 | 0–120 |
| bufferAfterMinutes | INT | NOT NULL, default 0 | 0–120 |
| priceCents | INT | NOT NULL, default 0 | ≥ 0 |
| color | CHAR(7) | NOT NULL, default `#2563EB` | hex |
| isActive | BOOLEAN | NOT NULL, default true |
| deletedAt | DATETIME(3) | NULL | archive |
| createdAt / updatedAt | DATETIME(3) | NOT NULL |

Indexes: `INDEX(businessId, isActive)`, `INDEX(businessId, categoryId)`, `INDEX(businessId, deletedAt)`.
Name uniqueness is enforced in the application among non-archived services (so archived names can be reused).

---

### 4.8 `StaffProfile`

| Column | Type | Constraints / default |
|---|---|---|
| id | VARCHAR(32) | PK |
| businessId | VARCHAR(32) | FK → Business, CASCADE |
| userId | VARCHAR(32) | NULL, FK → User, SET NULL | optional login |
| displayName | VARCHAR(120) | NOT NULL |
| title | VARCHAR(80) | NULL | e.g. "Senior Stylist" |
| bio | TEXT | NULL |
| email | VARCHAR(255) | NULL |
| phone | VARCHAR(30) | NULL |
| imageUrl | VARCHAR(500) | NULL |
| color | CHAR(7) | NOT NULL, default `#2563EB` |
| isActive | BOOLEAN | NOT NULL, default true |
| sortOrder | INT | NOT NULL, default 0 |
| deletedAt | DATETIME(3) | NULL |
| createdAt / updatedAt | DATETIME(3) | NOT NULL |

Constraints: `UNIQUE(businessId, userId)` (NULLs allowed many), `INDEX(businessId, isActive)`, `INDEX(businessId, sortOrder)`.

---

### 4.9 `StaffService`

| Column | Type | Constraints / default |
|---|---|---|
| staffId | VARCHAR(32) | FK → StaffProfile, CASCADE |
| serviceId | VARCHAR(32) | FK → Service, CASCADE |
| businessId | VARCHAR(32) | FK → Business, CASCADE |
| createdAt | DATETIME(3) | NOT NULL |

Primary key: `(staffId, serviceId)`. Indexes: `INDEX(businessId, serviceId)`, `INDEX(businessId, staffId)`.
The application verifies both rows belong to `businessId` before inserting.

---

### 4.10 `WorkingHours` (weekly recurring schedule)

| Column | Type | Constraints / default |
|---|---|---|
| id | VARCHAR(32) | PK |
| businessId | VARCHAR(32) | FK → Business, CASCADE |
| staffId | VARCHAR(32) | FK → StaffProfile, CASCADE |
| dayOfWeek | TINYINT | NOT NULL | 0 = Sunday … 6 = Saturday |
| startMinute | INT | NOT NULL | minutes from local midnight |
| endMinute | INT | NOT NULL | > startMinute, ≤ 1440 |
| createdAt / updatedAt | DATETIME(3) | NOT NULL |

Indexes: `INDEX(staffId, dayOfWeek)`, `INDEX(businessId, staffId)`.
Multiple intervals per weekday are allowed (e.g. 09:00–13:00 and 14:00–18:00). Overlap validation is application-level.

---

### 4.11 `TimeOff`

| Column | Type | Constraints / default |
|---|---|---|
| id | VARCHAR(32) | PK |
| businessId | VARCHAR(32) | FK → Business, CASCADE |
| staffId | VARCHAR(32) | FK → StaffProfile, CASCADE |
| startsAt | DATETIME(3) | NOT NULL | UTC |
| endsAt | DATETIME(3) | NOT NULL | UTC, > startsAt |
| type | ENUM(TimeOffType) | NOT NULL, default OTHER |
| reason | VARCHAR(255) | NULL |
| createdAt / updatedAt | DATETIME(3) | NOT NULL |

Indexes: `INDEX(businessId, staffId, startsAt, endsAt)`.

---

### 4.12 `Customer`

| Column | Type | Constraints / default |
|---|---|---|
| id | VARCHAR(32) | PK |
| businessId | VARCHAR(32) | FK → Business, CASCADE |
| firstName | VARCHAR(80) | NOT NULL |
| lastName | VARCHAR(80) | NOT NULL |
| email | VARCHAR(255) | NULL | normalized lowercase |
| phone | VARCHAR(30) | NULL | normalized digits/`+` |
| notes | TEXT | NULL | internal, never public |
| tags | JSON | NULL | array of strings (v1 optional) |
| marketingConsent | BOOLEAN | NOT NULL, default false |
| lastVisitAt | DATETIME(3) | NULL | maintained on completion |
| deletedAt | DATETIME(3) | NULL | archive |
| createdAt / updatedAt | DATETIME(3) | NOT NULL |

Indexes: `INDEX(businessId, lastName, firstName)`, `INDEX(businessId, email)`, `INDEX(businessId, phone)`, `INDEX(businessId, deletedAt)`.
Duplicate email/phone is prevented in the application scoped to business and non-archived rows; MySQL nullable unique indexes would block legitimate reuse after archival.

---

### 4.13 `Appointment`

| Column | Type | Constraints / default |
|---|---|---|
| id | VARCHAR(32) | PK |
| businessId | VARCHAR(32) | FK → Business, CASCADE |
| reference | VARCHAR(16) | NOT NULL, UNIQUE | human code, e.g. `BK-7F3K9Q` |
| staffId | VARCHAR(32) | FK → StaffProfile, RESTRICT |
| customerId | VARCHAR(32) | FK → Customer, RESTRICT |
| startsAt | DATETIME(3) | NOT NULL | UTC, inclusive |
| endsAt | DATETIME(3) | NOT NULL | UTC, exclusive; includes inter-service buffers |
| bufferBeforeMinutes | INT | NOT NULL, default 0 | snapshot for block calculation |
| bufferAfterMinutes | INT | NOT NULL, default 0 | snapshot |
| status | ENUM(AppointmentStatus) | NOT NULL, default PENDING |
| source | ENUM(AppointmentSource) | NOT NULL, default DASHBOARD |
| priceCents | INT | NOT NULL, default 0 | sum of item snapshots |
| currency | CHAR(3) | NOT NULL | business currency snapshot |
| customerNotes | TEXT | NULL | visible to staff |
| internalNotes | TEXT | NULL | never public |
| publicTokenHash | VARCHAR(64) | NULL, UNIQUE | manage/cancel link |
| publicTokenExpiresAt | DATETIME(3) | NULL | |
| createdById | VARCHAR(32) | NULL, FK → User, SET NULL |
| cancelledById | VARCHAR(32) | NULL, FK → User, SET NULL |
| cancelledAt | DATETIME(3) | NULL | |
| cancellationReason | VARCHAR(255) | NULL | |
| createdAt / updatedAt | DATETIME(3) | NOT NULL |

Indexes:
- `INDEX(businessId, startsAt, endsAt)` — calendar range
- `INDEX(businessId, staffId, startsAt, endsAt)` — conflict scan
- `INDEX(businessId, status, startsAt)` — filters/reports
- `INDEX(businessId, customerId, startsAt)` — customer history
- `UNIQUE(reference)`, `UNIQUE(publicTokenHash)`

Blocked interval = `startsAt - bufferBeforeMinutes` → `endsAt + bufferAfterMinutes`.

---

### 4.14 `AppointmentItem`

| Column | Type | Constraints / default |
|---|---|---|
| id | VARCHAR(32) | PK |
| businessId | VARCHAR(32) | FK → Business, CASCADE |
| appointmentId | VARCHAR(32) | FK → Appointment, CASCADE |
| serviceId | VARCHAR(32) | NULL, FK → Service, SET NULL |
| serviceName | VARCHAR(120) | NOT NULL | snapshot |
| durationMinutes | INT | NOT NULL | snapshot |
| bufferBeforeMinutes | INT | NOT NULL, default 0 | snapshot |
| bufferAfterMinutes | INT | NOT NULL, default 0 | snapshot |
| priceCents | INT | NOT NULL | snapshot |
| sortOrder | INT | NOT NULL, default 0 | |

Indexes: `INDEX(appointmentId, sortOrder)`, `INDEX(businessId, serviceId)`.
Items are immutable snapshots so historical revenue survives service edits/archival.

---

### 4.15 `AppointmentStatusEvent`

| Column | Type | Constraints / default |
|---|---|---|
| id | VARCHAR(32) | PK |
| businessId | VARCHAR(32) | FK → Business, CASCADE |
| appointmentId | VARCHAR(32) | FK → Appointment, CASCADE |
| fromStatus | ENUM(AppointmentStatus) | NULL | NULL on creation |
| toStatus | ENUM(AppointmentStatus) | NOT NULL |
| changedById | VARCHAR(32) | NULL, FK → User, SET NULL |
| reason | VARCHAR(255) | NULL |
| createdAt | DATETIME(3) | NOT NULL |

Indexes: `INDEX(appointmentId, createdAt)`, `INDEX(businessId, createdAt)`.
Append-only. Never updated or deleted.

---

## 5. Relationship & Delete Rules Summary

| Parent → Child | On delete |
|---|---|
| Business → Membership, Session(activeBusiness SET NULL), ServiceCategory, Service, StaffProfile, StaffService, WorkingHours, TimeOff, Customer, Appointment, AppointmentItem, StatusEvent | CASCADE (business deletion is not exposed in v1) |
| User → Membership, Session, PasswordResetToken | CASCADE |
| User → StaffProfile.userId, Appointment.createdById/cancelledById, StatusEvent.changedById | SET NULL (preserve history) |
| ServiceCategory → Service.categoryId | SET NULL |
| Service → StaffService | CASCADE |
| Service → AppointmentItem.serviceId | SET NULL |
| StaffProfile → StaffService, WorkingHours, TimeOff | CASCADE |
| StaffProfile → Appointment | RESTRICT (archive staff instead) |
| Customer → Appointment | RESTRICT (archive customer instead) |
| Appointment → AppointmentItem, StatusEvent | CASCADE |

---

## 6. Index & Query Map

| Query | Index used |
|---|---|
| Calendar range: appointments between dates | `(businessId, startsAt, endsAt)` |
| Conflict check for staff | `(businessId, staffId, startsAt, endsAt)` |
| Appointment list by status | `(businessId, status, startsAt)` |
| Customer history | `(businessId, customerId, startsAt)` |
| Customer search | `(businessId, lastName, firstName)` + email/phone indexes |
| Staff services on booking | PK `(staffId, serviceId)` |
| Staff schedule | `(staffId, dayOfWeek)` |
| Time off overlaps | `(businessId, staffId, startsAt, endsAt)` |
| Analytics revenue | `(businessId, status, startsAt)` |
| Public business lookup | `UNIQUE(slug)` |
| Manage booking | `UNIQUE(publicTokenHash)` |

---

## 7. Migration Order (Phase 1)

1. Enums + `Business`, `User`, `Membership`, `Session`, `PasswordResetToken`
2. `ServiceCategory`, `Service`
3. `StaffProfile`, `StaffService`, `WorkingHours`, `TimeOff`
4. `Customer`
5. `Appointment`, `AppointmentItem`, `AppointmentStatusEvent`

Prisma emits this as a single `init` migration generated from the final schema. Seed runs after migration.

---

## 8. Seed Plan (deterministic, re-runnable)

**Business:** "Lumen Studio" · slug `lumen-studio` · `Asia/Kolkata` · INR · published.

**Users:**
| Role | Email | Password (dev only) |
|---|---|---|
| OWNER | `owner@bookease.dev` | `Demo1234!` |
| ADMIN | `manager@bookease.dev` | `Demo1234!` |
| STAFF | `stylist@bookease.dev` | `Demo1234!` |

**Staff:** Aarav Mehta (Senior Stylist, linked to stylist user), Priya Nair (Colour Specialist, no login), Rohan Das (Consultant, no login).

**Services:** Signature Haircut (45m, ₹1,200), Hair Colour (120m + 15m buffer after, ₹4,500), Beard Sculpt (30m, ₹600), Express Facial (60m, ₹2,000), Skin Consultation (30m, ₹800), Head Massage (30m, ₹700).

**Customers:** 12 realistic Indian names with unique phones/emails; 3 archived; 2 without email.

**Appointments:** ~40 across the last 45 days and next 21 days:
- 60% COMPLETED with realistic revenue,
- 15% CONFIRMED / 10% PENDING in the future,
- 10% CANCELLED with reasons,
- 5% NO_SHOW.
Include one full day of bookings for calendar demonstration. No overlapping active appointments for the same staff.

**Schedules:** Mon–Sat 09:00–13:00 and 14:00–18:00; Sunday closed; one staff member has a partial day off and a vacation block.

**Idempotency:** upsert by stable natural keys (business slug, user email, service name, customer phone, appointment reference). Re-running seed resets demo appointments for the business within the fixture window only.

---

## 9. Data Integrity Rules Not Expressible in MySQL

These are enforced in `src/server/services/` and covered by tests:

1. No overlapping blocking appointments per staff (transaction + row lock).
2. Appointment must lie inside working hours and outside time off.
3. Staff must be assigned to every selected service.
4. Working-hour intervals must not overlap and must end after they start.
5. Status transitions must follow the allowed matrix.
6. `endsAt > startsAt`; item durations sum coherently with `endsAt`.
7. A customer email/phone must be unique per business among non-archived rows.
8. Service/category/staff must all belong to the same `businessId`.
9. Appointment cannot be moved to the past (except explicit backfill with OWNER role).
10. Public booking token must be unexpired and match the hash.

Add MySQL `CHECK` constraints where Prisma can express them via raw SQL follow-up migrations (e.g. `endsAt > startsAt`), but never rely on them alone.
