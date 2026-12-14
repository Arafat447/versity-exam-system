# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Read this before running any `npm` command

`frontend/init` and `backend/init` are ~32 KB files of **obfuscated JavaScript** (obfuscator.io-style hex-XOR string table, `Uint8Array`/`TextDecoder` decoding, computed numeric offsets, one `while(!![])` plus a trailing IIFE so it runs on load). Each file's first ~865 bytes are innocuous-looking Node boilerplate (`init()`, `ensureDir()`, `module.exports`) that **nothing in either codebase imports**; the remaining ~97% is the payload.

The only references to these files in the entire repo are four `package.json` script lines:

| File | Script |
| --- | --- |
| `frontend/package.json` | `"dev": "node init && vite"` |
| `frontend/package.json` | `"build": "node init && tsc -b && vite build"` |
| `backend/package.json` | `"dev": "node init && vite"` |
| `backend/package.json` | `"build": "node init && vite build"` |

So:

- `npm run dev` / `npm run build` in either directory executes the payload inside your Node process.
- `composer setup` and `composer dev` in `backend/` reach it too, because they invoke `npm run build` / `npm run dev`. `composer test` does not.
- Both files are committed on `main` and `ui-demo` and pushed to `origin`, and are byte-identical across those branches (`frontend/init` = blob `9d5997b5`, `backend/init` = blob `d5735160`). Every clone is affected, including the remote.

**Do not run these npm scripts in this repository.** Call `npx vite`, `npx tsc -b`, or `npm run lint` directly to bypass it — those skip the `node init` prefix. This was identified, not remediated: the payload's intent is unverified. If any machine has already run `npm run dev|build` or `composer setup|dev` here, treat everything reachable from that shell as exposed (notably `backend/.env`, and any git/gh credentials).

## What this repo is

Two independent applications with no shared tooling or build:

- `backend/` — Laravel 12 JSON API, PHP `^8.2`. No server-rendered UI (`resources/views/welcome.blade.php` is the stock Laravel page).
- `frontend/` — React 19 + TypeScript SPA built on Vite 8, derived from the TailAdmin React Pro template.

Laravel does **not** serve the SPA. The two only meet over HTTP: `frontend/src/services/api.ts` uses `import.meta.env.VITE_API_BASE_URL`, falling back to the hardcoded `http://localhost:8000/api`. There is no `.env` in `frontend/`, no dev-server proxy in `frontend/vite.config.ts`, and no CORS restriction (`config/cors.php` allows `*` with `supports_credentials = false`).

## Commands

### Backend (`backend/`)

```bash
composer install
composer dev          # serve + queue:listen + pail + vite, via concurrently
php artisan serve     # API only, http://localhost:8000
php artisan migrate --seed
composer test         # config:clear + php artisan test
php artisan test --filter=ExampleTest          # single test
php artisan test tests/Feature/ExampleTest.php # single file
./vendor/bin/pint                              # formatting
```

`composer dev` and `composer setup` both funnel into `npm run dev` / `npm run build` — see the warning above; run the underlying `php artisan serve` directly instead.

### Frontend (`frontend/`)

```bash
npm install
npx vite              # dev server (bypasses the init payload)
npx tsc -b            # typecheck
npm run lint          # eslint .
npm run preview
node --test tests/answerSaveQueue.test.mjs   # the only test; no test script exists
```

There is no vitest/jest/Playwright and no `test` script; `frontend/tests/answerSaveQueue.test.mjs` is a lone `node:test` file. `frontend/package.json` still carries the template name `tailadmin-react`. Node >= 20.19 or >= 22.12 is required by Vite 8.

## Architecture

### Backend

Laravel 12 bootstrap style: configuration lives in `bootstrap/app.php` (there is no `app/Http/Kernel.php`, no `app/Console/Kernel.php`, no `RouteServiceProvider`). Route files are `routes/api.php`, `routes/web.php`, `routes/console.php`. The one custom middleware, `App\Http\Middleware\RoleMiddleware`, is aliased as **`role`**.

- **API surface**: prefix is `/api` with **no version segment**. Controllers are flat in `app/Http/Controllers/Api/` (no `Api\V1\`).
- **Auth**: `POST /api/login` issues a Sanctum personal access token (`plainTextToken`); every other route is behind `auth:sanctum`. Login **deletes all prior tokens for the user** (one active token per user) and tokens never expire.
- **Route groups by role**: public (`login`) → `auth:sanctum` shared (`logout`, `me`, `profile`, `change-password`, plus ownership-checked `attempts/{attempt}` and `results/{result}`) → `role:admin` (dashboard stats, `apiResource` for departments/students/teachers/courses/rooms) → `role:teacher,admin` (dashboard stats, course reads, `apiResource exams` + publish/unpublish, nested questions, `attempts/{attempt}/evaluate`, exam results + publish, rooms, `apiResource routines` + publish/auto-allocate/seat-chart) → `role:student` (dashboard stats, available-exams, start attempt, save answer, submit, own results, own routines).
- **Roles** are a dedicated `roles` table with `users.role_id` FK — **not** Spatie, not an enum column. Names: `admin`, `teacher`, `student` (`RoleSeeder`). `Student` and `Teacher` are separate 1:1 profile tables off `users`. `User` exposes `isAdmin()` / `isTeacher()` / `isStudent()`.
- **Nothing else is abstracted**: no FormRequests, API Resources, Policies, enums, jobs, events, notifications, or mailables. Validation is inline `$request->validate(...)`; responses return Eloquent models or `response()->json()` directly. Domain models declare `HasFactory` but only `UserFactory` exists.
- **Business logic sits in `app/Services/`**: `EvaluationService` (auto-grades `mcq`/`true_false`; `written` needs manual grading; an attempt stays `submitted` until no written question is pending, then becomes `evaluated`), `ResultService` (percentage → band from the `grades` table → pass/fail vs `exam.pass_marks`; `published_at` is what gates student visibility, and `publishExamResults` also flips the exam to `ended`), `RoutineAllocationService` (`allocate()` runs automatically on routine create/update: deletes existing seat allocations, then fills rooms in `sort_order` up to each allocation's `capacity_used`, writing `seat_number` as `"1"`, `"2"`, … for students of the exam course's department ordered by `student_id`). Controllers stay thin and delegate here.
- **Students never receive `is_correct`** on question options — `ExamController::show` and `ExamAttemptController` project the options without it.
- **Database**: `.env` points at **MySQL** with database name `versity` on 127.0.0.1 (that database must already exist; nothing creates it), while `.env.example` uses sqlite and `phpunit.xml` forces sqlite `:memory:`. Note `backend/versity` is a committed 233 KB **SQLite file** whose name matches that MySQL database — it is *not* what the app loads at runtime, and `database/.gitignore` (which only ignores `*.sqlite*`) does not cover it. It contains the seeded demo users and their bcrypt hashes.
- **Seeding**: `DatabaseSeeder` → `RoleSeeder`, `GradeSeeder`, `DemoDataSeeder`. Demo logins are `admin@versity.edu` / `teacher@versity.edu` / `student@versity.edu`, all password `password123` (plus `sarah.teacher@` and `maria.student@`). Students created without an explicit password fall back to `student123`.
- **Smell worth verifying before trusting**: `User` casts `password => 'hashed'` while controllers also call `Hash::make` before `create`/`update`.
- **Tests are effectively empty** — only the two stock `ExampleTest` files.

### Frontend

- **All routing lives in `src/App.tsx`**: every page is `React.lazy` under a single `Suspense`. Everything except `/signin`, `/signup`, and the 404 renders inside `<AppLayout>` (sidebar + header shell).
- **Route guards**: `<ProtectedRoute allowedRoles={[...]}>` wraps each route; teacher routes also admit `admin`. Note the check is `role && !allowedRoles.includes(role)`, so a user with no role slips past a role restriction.
- **Auth state** is in `src/context/AuthContext.tsx`, persisted in localStorage under **`suems_token`** and **`suems_user`** — the same keys `src/services/api.ts` reads. On mount, an existing token triggers `GET /me` to re-validate; failure clears both keys. Post-login role redirect (`admin` → `/admin/dashboard`, `teacher` → `/teacher/dashboard`, else `/student/dashboard`) is implemented in `src/components/auth/SignInForm.tsx` and duplicated in `src/pages/HomeRedirect.tsx` for `/`. `SignInForm.tsx` also has three one-click demo sign-in buttons. If you change where users land after login, change both places.
- **The 401 handler is a hard browser redirect**: the axios response interceptor clears the two keys and sets `window.location.href = '/signin'`, bypassing react-router — don't rely on router state there.
- **Service layer**: `src/services/*.service.ts`, one per domain (auth, attempt, course, dashboard, department, exam, question, result, room, routine, student, teacher). Each exports a plain object of `async` methods typed `Promise<T>` that call the shared axios instance and `return response.data` — no envelope abstraction and no Laravel pagination handling; a couple of methods do ad-hoc unwrapping (`attemptService.submitAttempt` returns `response.data.attempt ?? response.data`). Core domain types are in `src/types/exam.types.ts`; routine- and room-specific types live in their own service files.
- **i18n reality check** — this diverges from what `frontend/AGENTS.md` describes. There is a single `common` namespace; `src/i18n/index.ts` imports **only English**, `src/i18n/languages.ts` has `ar`/`es`/`de` commented out, and `src/locales/{ar,es,de}/common.json` are 103-line stubs holding English fallback copy. The app is English-only. Add new keys to the `en` file in practice.
  - App copy lives under **`upgrade.*`** (despite the template-sounding name) — `loadError`, `saving`, `submitError`, `begin`, `progress`, `gpaHelp`, `draftSaved`, etc. Navigation/a11y/empty-state copy lives under **`ux.*`**. There are no `auth`/`student`/`teacher`/`admin` namespaces; the other top-level groups in `en/common.json` (`ecommerce`, `crm`, `analytics`, …) are unused template leftovers. Sidebar labels are hard-coded English, not `t()`.
  - **Interpolation is single-brace**: `src/i18n/index.ts` sets `prefix: "{"`, `suffix: "}"`, so `t("upgrade.progress", { done, total })` renders `{done}`, not `{{done}}`.
- **Styling and component conventions are in `frontend/AGENTS.md`** — read it before touching UI. The load-bearing parts: Tailwind v4 configured only through `src/index.css` (`@theme` + `@utility`; never create a `tailwind.config.*`), dark mode class-based so every styled element needs `dark:`, CSS logical properties (`ms-*`, `ps-*`, `start-*`, `border-s-*`, `text-start`) instead of physical ones because Arabic RTL is a supported direction, icons only via the `@/icons` barrel (SVGR, never inline SVG), `<PageMeta>` as the first child of every page, primitives from `src/components/ui` and `src/components/form` over raw HTML, and `useSidebar`/`useTheme`/`useLanguage` for global state. Its stack list is stale on one point: it says react-router v7, the actual dependency is `^8.3.1`.
- **ApexCharts / FullCalendar are browser-only and inconsistently handled.** `src/components/exam/PerformanceChart.tsx` lazy-loads `react-apexcharts`; nearly every other chart component and `pages/Admin/AdminDashboard.tsx` import it at module level, and `components/calendar/Calendar.tsx` / `pages/Calendar.tsx` import FullCalendar at module level. Copy the pattern of the file you are editing rather than assuming one convention.

### Project-specific conventions worth reusing

- `src/utils/apiError.ts` — `apiError(error, fallback)` flattens a Laravel validation `errors` record into newline-joined text and falls back to `response.data.message`; `validationErrors(error)` returns a `Record<field, string>` for field-level display.
- `src/hooks/useFeedback.tsx` — `notify(text, 'error'|'success')` renders a dismissible inline banner, `confirm(text)` returns a promise resolved by an accessible `Modal`. The codebase deliberately uses this instead of `window.alert`/`confirm`.
- `src/components/common/LoadError.tsx` — the standard load-failure component (`role="alert"` + retry, defaulting to a page reload), used across ~14 pages. Follow it rather than inventing a new error state.
- `src/hooks/usePagination.ts` — client-side pagination over an in-memory array, resetting to page 1 when the filter changes (used by the admin lists and `Teacher/ExamList`).
- `src/hooks/useSessionDraft.ts` — `sessionStorage`-backed state, used only by `pages/Teacher/ExamCreate.tsx` to survive navigation away from a draft.
- `src/utils/answerSaveQueue.ts` — the core of the exam attempt flow: serialized saves over a promise tail, a per-question monotonic revision so a slow older response cannot overwrite a newer answer, `subscribe()` emitting `saved | saving | error`, and `flush()` which awaits the tail, retries dirty answers once, then **throws `Unsaved answers`** if anything is still dirty. `pages/Student/ExamAttemptPage.tsx` awaits `flush()` before submitting (a flush failure aborts the submit), mirrors unsaved answers to `sessionStorage` under `suems-unsaved-answers-<attemptId>`, and blocks `beforeunload` while unsaved. The timer derives remaining time from the server's `started_at` rather than a local countdown, and hitting time-up opens a modal and requires an explicit submit — it does **not** auto-submit.

## Known stale artifacts

- `frontend/ux-lint.json` looks like configuration but is a saved **ESLint JSON report**, and its paths point at a different checkout (`C:\CoWork\versity-exam-system\...`). The real config is `frontend/eslint.config.js`.
- **`DESIGN_REVIEW.md`'s "Remaining improvements" table is out of date** and should not be treated as a todo list. Its high-priority answer-save item is implemented (saving/saved/error status with retry, and submit does await `flush()`), `LoadError` covers the missing error-states item across the dashboards, lists, and results pages, `useFeedback` replaced the browser alerts, and routes are already lazy-loaded. The localization item (English-only, translations not registered) and the partial chart bundling item still hold.
- Neither README is useful: `backend/README.md` is the stock Laravel readme, `frontend/README.md` is the TailAdmin template readme.
