# SUEMS — University Exam System Documentation

Complete end-to-end documentation for the **versity-exam-system** repository: a Laravel 12 JSON API (`backend/`) plus a React 19 + TypeScript SPA (`frontend/`) implementing the full university examination lifecycle — administration, exam authoring, room and seat allocation, timed online exams with resilient answer saving, manual grading, and published results with grades and GPA.

---

## Reading order

| Document | What it covers |
| --- | --- |
| **[01 — Overview & Architecture](01-overview-and-architecture.md)** | What the system is, the tech stack, the repository layout, how the two applications connect over HTTP, the role model, architectural patterns, the TailAdmin template residue, and the ⚠️ security note on the `init` files. |
| **[02 — Database Schema](02-database-schema.md)** | Every table, column, type, constraint, index and foreign key; a Mermaid ERD; the seeded grade scale; the seven cross-table invariants. |
| **[03 — API Reference](03-api-reference.md)** | All 63 API endpoints with HTTP verb, path, middleware tier, request fields and validation rules, response shapes, error statuses, and side effects. Includes an endpoint index. |
| **[04 — Feature Guide](04-feature-guide.md)** | Every feature end to end — what it does, who uses it, the screens and API calls involved, and how the pieces fit together. Organised by role and journey. |
| **[05 — Frontend Guide](05-frontend-guide.md)** | SPA architecture: entry point, providers, the route table, the full service layer, types, hooks, utilities, layout, i18n, domain components, styling conventions, and testing. |
| **[06 — Setup & Operations](06-setup-and-operations.md)** | Prerequisites, install/migrate/seed/run steps (with the ⚠️ safe command table), demo accounts, environment variables, tests, and deployment. |
| **[07 — Known Issues & Gaps](07-known-issues-and-gaps.md)** | Verified defects and gaps across security, backend correctness, frontend, testing, and configuration — with a suggested priority order. |

---

## Quick start (safe commands)

> ⚠️ **Never run `npm run dev`, `npm run build`, `composer setup`, or `composer dev` in this repository.** They execute an obfuscated payload. See [`07` §1](07-known-issues-and-gaps.md#1--security-the-obfuscated-payloads).

```bash
# Backend
cd backend
composer install
php artisan key:generate
# MySQL: CREATE DATABASE versity;  (nothing creates it for you)
php artisan migrate --seed
php artisan serve                 # http://localhost:8000

# Frontend  (use npx vite — but see 07 §1.3: it loads frontend/postcss.config.js)
cd frontend
npm install
npx vite
```

Demo logins (all `password123`): `admin@versity.edu`, `teacher@versity.edu`, `student@versity.edu`.

---

## The system in one picture

```
                       ┌──────────────────────────────┐
                       │   frontend/  React 19 SPA    │
                       │   routes → ProtectedRoute     │
                       │   services/*.service.ts       │
                       │   axios instance (api.ts)     │
                       └──────────────┬───────────────┘
                                      │  HTTP/JSON
                                      │  Authorization: Bearer <sanctum token>
                                      ▼
                       ┌──────────────────────────────┐
                       │  backend/  Laravel 12 API     │
                       │  routes/api.php  (63 routes)  │
                       │  auth:sanctum + role middleware│
                       │  Controllers → Services        │
                       │  Eloquent models               │
                       └──────────────┬───────────────┘
                                      ▼
                       ┌──────────────────────────────┐
                       │  MySQL 8  ·  database `versity`│
                       │  12 domain tables             │
                       └──────────────────────────────┘
```

### Three roles, one lifecycle

```
ADMIN                          TEACHER                              STUDENT
─────                          ───────                              ───────
Departments                    Author exam (3-step wizard)          Browse available exams
Faculty / Teachers    ──────►  Question bank + answer key  ──────►  Readiness gate → Take exam
Students                     Schedule routine + rooms              (timed, auto-saved)
Courses                      Auto-allocate seats                    Submit
Exam rooms                   Grade written answers        ──────►  Await grading → Await publication
                              Publish results              ──────►  Published result + grade + GPA
```

### The three service classes that hold the business logic

| Service | Responsibility |
| --- | --- |
| `EvaluationService` | Auto-grades `mcq` / `true_false`; `written` questions need manual grading; an attempt stays `submitted` until no written question is pending, then becomes `evaluated`. |
| `ResultService` | Percentage → grade band from the `grades` table → pass/fail vs `exam.pass_marks`; `published_at` gates student visibility; publishing results also ends the exam. |
| `RoutineAllocationService` | Distributes students into rooms: delete existing seat allocations, then fill rooms in `sort_order` up to each allocation's `capacity_used`, writing `seat_number` as `"1"`, `"2"`, … for students of the exam course's department ordered by `student_id`. |

---

## Conventions at a glance

### Backend

- API prefix `/api`, **no version segment**; controllers are flat in `app/Http/Controllers/Api/`.
- Laravel 12 bootstrap style — no `Http/Kernel.php`, no `Console/Kernel.php`, no `RouteServiceProvider`.
- Roles live in a dedicated `roles` table with a `users.role_id` FK — **not** Spatie, **not** an enum column.
- No FormRequests, API Resources, Policies, enums, jobs, events, notifications, or mailables. Validation is inline; responses are Eloquent models or `response()->json()`.
- Bearer-token auth via Sanctum. Login **revokes all prior tokens**; tokens **never expire**.
- No server-side pagination and no response envelope — lists come back as bare JSON arrays.

### Frontend

- All routing in `src/App.tsx`; every page is `React.lazy`-loaded under one `<Suspense>`.
- Services live in `src/services/*.service.ts` — plain objects of `async` methods returning `response.data`.
- Auth state in `src/context/AuthContext.tsx`; persisted under **`suems_token`** and **`suems_user`**.
- The 401 handler is a **hard browser redirect** to `/signin`, bypassing react-router.
- Tailwind v4 configured **only** through `src/index.css` (`@theme` + `@utility`) — never create a `tailwind.config.*`.
- CSS **logical properties** (`ms-*`, `ps-*`, `start-*`, `border-s-*`, `text-start`) because Arabic RTL is supported.
- Icons only via the `@/icons` barrel (SVGR) — never inline SVG.
- `<PageMeta>` is the first child of every page.
- i18n is **English only** in practice; interpolation is **single-brace** (`{done}`, not `{{done}}`).
- `src/utils/answerSaveQueue.ts` is the core of the exam flow — serialised saves, a monotonic per-question revision, `saved | saving | error` status, and a `flush()` that throws `Unsaved answers` if anything is still dirty.

---

## Documentation scope

Every statement in these documents was verified against the code in this repository. Where behaviour is surprising, ambiguous, or a genuine defect, it is called out in [`07 — Known Issues & Gaps`](07-known-issues-and-gaps.md) rather than smoothed over.
