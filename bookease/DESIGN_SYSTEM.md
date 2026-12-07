# BookEase — Design System

> **Direction:** premium enterprise SaaS. White canvas, navy structure, blue action accents, disciplined spacing.
> Reference implementation: `src/components/ui/` (built in Phase 1). Tokens live in `src/app/globals.css`.

---

## 1. Brand Foundation

| Token | Hex | Usage |
|---|---|---|
| `--navy-950` | `#071628` | sidebar footer, darkest text |
| `--navy-900` | `#0B1F3A` | primary brand, headings, sidebar, chart series 1 |
| `--navy-800` | `#122B4D` | hover on navy, sidebar active gradient end |
| `--navy-700` | `#1B3A63` | muted brand, chart series 2 |
| `--blue-700` | `#1D4ED8` | pressed action |
| `--blue-600` | `#2563EB` | primary CTA, links, focus ring |
| `--blue-500` | `#3B82F6` | hover accent, chart series 3 |
| `--blue-100` | `#DBEAFE` | selected rows, info surfaces |
| `--blue-50` | `#EFF6FF` | subtle highlight |
| `--canvas` | `#F7F9FC` | app background |
| `--surface` | `#FFFFFF` | cards, tables, sidebar |
| `--border` | `#E5EAF1` | 1px borders, dividers |
| `--border-strong` | `#CBD5E1` | inputs, hover borders |
| `--text` | `#0F172A` | primary text |
| `--text-secondary` | `#475569` | labels, secondary copy |
| `--text-muted` | `#94A3B8` | placeholders, metadata |
| `--success` | `#0F9D6E` | confirmed, completed, positive delta |
| `--warning` | `#D97706` | pending, attention |
| `--danger` | `#DC2626` | cancelled, destructive, errors |
| `--info` | `#2563EB` | informational |
| `--violet` | `#7C3AED` | no-show / secondary series (sparingly) |

**Usage ratio:** ~70% white/neutral, 20% navy, 10% accent. Blue is for action and data, never large backgrounds in the dashboard.
**Gradients:** allowed only on the marketing hero and the auth brand panel (`navy-950 → navy-800`), never on cards or tables.

---

## 2. Typography

- **Family:** Inter (via `next/font/google`), fallback `ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif`.
- **Numerals:** tabular for tables, stats and money (`font-variant-numeric: tabular-nums`).

| Role | Size / line-height | Weight | Usage |
|---|---|---|---|
| Display | 40/48 (mobile 32/40) | 700, -0.02em | marketing hero |
| H1 | 28/36 | 700, -0.01em | page titles |
| H2 | 20/28 | 650 | section titles |
| H3 | 16/24 | 600 | card titles |
| Body | 14/22 | 400 | default UI |
| Body strong | 14/22 | 600 | table primary cell |
| Small | 12/18 | 500 | labels, help text |
| Micro | 11/16 | 600, 0.04em, uppercase | overline, table group headers |
| Metric | 32/40 | 700, tabular | stat card value |

Headings use navy `#0B1F3A`, not pure black. Body uses `#0F172A` / `#475569`.

---

## 3. Spacing, Radius, Elevation

- **Spacing scale:** 4, 8, 12, 16, 20, 24, 32, 40, 48, 64. Use 8pt rhythm.
- **Content padding:** 32px desktop, 24px tablet, 16px mobile.
- **Max content width:** 1440px, centered.
- **Radius:** `sm 8px` (inputs/badges), `md 10px` (buttons), `lg 12px` (cards), `xl 16px` (modals, auth panel), `full` (avatars, pills).
- **Borders:** 1px `#E5EAF1`; inputs 1px `#CBD5E1`.
- **Shadows:** `card: 0 1px 2px rgba(15,23,42,.04)`; `raised: 0 8px 24px rgba(15,23,42,.08)`; `modal: 0 24px 64px rgba(7,22,40,.24)`. No glow shadows.
- **Focus:** `0 0 0 3px rgba(37,99,235,.22)` + 1px blue border. Never remove outline without replacement.

---

## 4. Layout

```
┌──────────────┬──────────────────────────────────────────────┐
│ Sidebar 264  │ Topbar 64                                    │
│ navy         ├──────────────────────────────────────────────┤
│              │ Page header (title, description, actions)    │
│ logo         │                                              │
│ business     │ Content (cards, tables, charts)              │
│ nav groups   │ max 1440, padding 32                         │
│              │                                              │
│ help / user  │                                              │
└──────────────┴──────────────────────────────────────────────┘
```

- Sidebar: fixed, `navy-900`, 264px wide. Sections: Overview, Schedule (Appointments, Calendar), Catalog (Services, Staff), Customers, Insights (Analytics), bottom: Settings, help, user.
- Nav item: 40px height, 10px radius, icon 18px, label 14px/500. Idle `rgba(255,255,255,.72)`, hover `rgba(255,255,255,.08)`, active white text on `rgba(59,130,246,.18)` with 3px blue left indicator.
- Business switcher at top: name, plan badge, chevron. Opens dropdown.
- Topbar: white, 1px bottom border, page breadcrumb/title, global search (Phase 8), notification bell, avatar menu. Sticky.
- Mobile (`<1024px`): sidebar becomes an overlay drawer with backdrop; topbar shows menu button. Content padding 16px.
- Auth pages: 44% navy brand panel with tagline + proof points, 56% white form; mobile hides panel, shows compact logo.

---

## 5. Components

### Button
Heights: `sm 32`, `md 40`, `lg 44`. Padding x: 12/16/20. Radius 10. Font 14/600.
- **Primary:** blue-600 bg, white text, hover blue-700.
- **Secondary:** white bg, border `#CBD5E1`, navy text, hover `#F8FAFC`.
- **Ghost:** transparent, slate text, hover `#F1F5F9`.
- **Danger:** red-600 bg, white text (confirmations only).
- **Quiet danger:** red text, transparent, hover red-50.
- **Icon button:** 40×40, radius 10.
- Disabled: 45% opacity, no pointer. Loading: spinner replaces leading icon, label stays, width stable.
- Always a visible focus ring; minimum 44px touch target on mobile.

### Input / Select / Textarea
40px height (textarea auto), 10px radius, white bg, border `#CBD5E1`. Placeholder `#94A3B8`. Focus blue ring. Error: red border + 12px message with alert icon. Success: optional green check. Label 13/600 above, hint 12 below. Required marker `*` in red.

### Card
White, 1px border, 12px radius, card shadow, 20–24px padding. Header row: title 16/600 + optional description 13 + action. No nested cards.

### Stat Card
Label 12/600 uppercase muted, value 32/700 tabular, delta pill 12/600 (green/red with arrow), 7-day sparkline optional. Icon in 36px tinted square top-right.

### Badge (status)
Pill, 22px height, 11px/600 uppercase tracking. Dot 6px.
| Status | Text | Background |
|---|---|---|
| PENDING | `#B45309` | `#FEF3C7` |
| CONFIRMED | `#1D4ED8` | `#DBEAFE` |
| COMPLETED | `#047857` | `#D1FAE5` |
| CANCELLED | `#B91C1C` | `#FEE2E2` |
| NO_SHOW | `#6D28D9` | `#EDE9FE` |
| ACTIVE | `#047857` | `#D1FAE5` |
| INACTIVE | `#475569` | `#F1F5F9` |

### Table
- Header: 40px, canvas-tinted `#F8FAFC`, 12/600 uppercase muted, sticky within scroll container.
- Rows: 48px, 1px bottom border, hover `#F8FAFC`, selected `#EFF6FF`.
- Cell padding 16px; first/last 20px. Numeric right aligned + tabular.
- Sortable header: chevron on hover/active; active column navy text.
- Toolbar: search left, filters as secondary buttons/pills, column count, `Export` ghost, primary action right.
- Pagination footer: "Showing 1–20 of 148", page size select, prev/next + page numbers.
- Empty: icon 40px muted, title 15/600, one-line description, primary CTA.
- Mobile: horizontal scroll with sticky first column; optional card list for appointments/customers.

### Modal / Confirm
580px max (forms 640), 16px radius, header 20/24 with close, body 24px padding, footer right-aligned actions. Backdrop `rgba(7,22,40,.45)` + blur 2px. Focus trap, Esc, restore focus. Destructive confirms: red icon in tinted circle, outcome-specific title, verb button ("Cancel appointment").

### Toast
Bottom-right (top-center mobile), 360px, white, 12px radius, 1px border, raised shadow, 4px left accent by type, icon, title 14/600, message 13, close. Auto-dismiss 5s, pause on hover. Max 3 stacked. `role="status"` / `aria-live="polite"`.

### Tabs
Underline style, 40px, 14/600, active navy with 2px blue underline. Used for Staff detail (Profile / Schedule / Time off / Appointments). No pill tabs in content areas.

### Charts
- Recharts only. Height 280–320px. Grid: horizontal only, `#EEF2F7`, 1px dashed.
- Axis labels 12px muted, no axis lines except baseline.
- Area chart: navy line 2px, gradient fill from 12% to 0 opacity.
- Bar chart: 8px top radius, series palette below.
- Tooltip: white card, 1px border, raised shadow, 12px text, value bold tabular.
- Legend: 12px, dot 8px, top-right.
- Palette: `#0B1F3A`, `#2563EB`, `#0EA5E9`, `#10B981`, `#F59E0B`, `#EF4444`, `#7C3AED`.
- Never rely on color alone: label series and provide a table export.

### Calendar
- Week view: time gutter 64px, day/hour grid, staff columns with sticky headers, 30-min rows (week) / 15-min (day).
- Event block: staff color at 12% tint, 3px left bar, 12/600 title, 11px time, radius 6, hover raised.
- "Now" line: blue 2px with dot.
- Closed/off-hours: subtle diagonal hatch or muted canvas.
- Month view: 7×6 grid, day number, up to 2 event chips + "+N more", today outlined.
- Mobile: day agenda list grouped by time; week/month available via toggle.
- Click empty → prefilled create; click event → detail panel.

### Empty / Loading / Error
- **Empty:** 64px tinted icon circle, title, description, CTA. Used in every list and chart with no data.
- **Loading:** skeletons matching final layout (not spinners for pages). Table skeleton 8 rows; chart skeleton with axis bars; card skeleton.
- **Error:** inline card with red-tinted icon, "Something went wrong", short explanation, `Try again` button, optional reference id. Route-level errors also offer "Back to dashboard".

---

## 6. Content & Tone

- Clear, calm, operational. "Appointment confirmed", not "Woohoo!".
- Buttons are verbs: `New appointment`, `Save service`, `Cancel appointment`.
- Empty states guide the next action: "No services yet. Add your first service to start taking bookings."
- Errors say what to do: "This time overlaps with Aarav's 10:30 appointment. Choose another slot."
- No exclamation marks in system messages, no emoji as icons, no lorem ipsum.

---

## 7. Accessibility Standards

- WCAG 2.1 AA contrast for text and interactive states.
- Every input has a visible `<label>`; errors linked with `aria-describedby`.
- Dialogs: `role="dialog"`, `aria-modal`, labelled by title, focus trap, Esc, focus restore.
- Icon-only buttons have `aria-label` + tooltip.
- Keyboard: full tab order, Enter/Space activation, arrow keys in menus, focus visible.
- Status conveyed by text + color, never color alone.
- Tables: `<caption class="sr-only">`, `scope="col"`, sortable `aria-sort`.
- Motion respects `prefers-reduced-motion`.
- Minimum target 44×44 on touch.

---

## 8. Responsive Breakpoints

| Name | Width | Behavior |
|---|---|---|
| `sm` | 640 | 2-col stat grid |
| `md` | 768 | 2-col forms, table scroll |
| `lg` | 1024 | sidebar visible, 3-col stats |
| `xl` | 1280 | 4-col stats, side panels |
| `2xl` | 1536 | content capped at 1440 |

Test at 360, 390, 768, 1024, 1440.

---

## 9. Anti-Patterns (do not ship)

- Purple/indigo "AI template" gradients, glassmorphism everywhere, floating blobs.
- Rounded-3xl cards with 40px padding and 12px body text.
- Emoji in navigation or status badges.
- Tables without empty state or without mobile strategy.
- Raw browser `alert()` / `confirm()`.
- Inconsistent button heights or two primary buttons in one view.
- Charts with 3D effects, unlabeled axes, or color-only legends.
- Placeholder content pretending to be real data (demo data must be labeled).
