# Overview & Architecture

## 1. What SUEMS is

**SUEMS — Student University Examination Management System.** A two-tier web application for running a university's examination lifecycle end to end:

1. **Administration** — maintain the academic structure (departments, faculty, students, courses, exam rooms).
2. **Examination** — teachers author exams and questions, publish them, schedule sittings with room/seat allocation, grade the written responses, and publish results.
3. **Examination** — students discover available exams, take them under a timer with resilient answer saving, see their seat assignment, and read published results with grades and GPA.

The project ships as **two independent applications** with no shared tooling, no shared build, and no shared package manager:

```
versity-exam-system/
├── backend/     Laravel 12 JSON API (PHP ^8.2)
└── frontend/    React 19 + TypeScript SPA (Vite 8)
```

Laravel **does not serve the SPA**. `resources/views/welcome.blade.php` is the stock Laravel welcome page and `GET /` returns it. The two applications meet **only over HTTP**.

---

## 2. Technology stack

### Backend

| Concern | Choice | Detail |
| --- | --- | --- |
| Framework | Laravel **12** | `laravel/framework: ^12.0` |
| Language | PHP `^8.2` | Verified locally on PHP 8.3.37 (ZTS) |
| Auth | Laravel **Sanctum** `^4.0` | Personal access tokens, bearer scheme |
| Database | MySQL (runtime) / SQLite (tests) | `DB_CONNECTION=mysql` in `.env`; `phpunit.xml` forces sqlite `:memory:` |
| Queue / cache / session | `database` driver | Present, but no jobs are dispatched by the app |
| Tests | PHPUnit `^11.5` | Effectively empty — two stock `ExampleTest` files |
| Formatting | Laravel Pint `^1.24` | `./vendor/bin/pint` |
| Laravel 12 skeleton | Yes | No `app/Http/Kernel.php`, no `app/Console/Kernel.php`, no `RouteServiceProvider` |

### Frontend

| Concern | Choice | Detail |
| --- | --- | --- |
| UI | React **19.2** + `react-dom` 19.2 | `^19.2.7` |
| Language | TypeScript `^5.8` | Strict project references (`tsconfig.app.json` / `tsconfig.node.json`) |
| Build | Vite **8.2** | `vite: ^8.2.2`; requires Node `>= 20.19` or `>= 22.12` |
| Routing | `react-router` `^8.3.1` | v8, not v7 as `frontend/AGENTS.md` claims |
| HTTP | `axios` `^1.20` | Single configured instance in `src/services/api.ts` |
| Styling | Tailwind CSS `^4.3` | CSS-first config via `@theme` + `@utility` in `src/index.css` — **no `tailwind.config.*` exists** |
| Charts | `apexcharts` `^7.1` + `react-apexcharts` `^2.1` | Browser-only; bundling is inconsistent (see §7) |
| Calendar | `@fullcalendar/react` `^7.1` | Browser-only |
| i18n | `i18next` `^26.4` + `react-i18next` `^17` | **English only in practice** |
| Icons | `vite-plugin-svgr` `^5.2` | SVG → React components via the `@/icons` barrel |
| Lint | ESLint `^10.10` | Flat config at `frontend/eslint.config.js` |
| Tests | `node:test` | One file: `frontend/tests/answerSaveQueue.test.mjs`. No vitest/jest/Playwright, no `test` script |

**Provenance.** The SPA is derived from the **TailAdmin React Pro** template (`package.json` still says `"name": "tailadmin-react"`, `"version": "2.4.0"`). A meaningful amount of template surface is still present and unused — see §7.

---

## 3. Repository layout

### `backend/`

```
app/
  Http/Controllers/Api/   14 flat controllers, no Api\V1\ namespace
  Http/Middleware/        RoleMiddleware (aliased `role`)
  Models/                 19 Eloquent models
  Providers/              AppServiceProvider (empty)
  Services/               EvaluationService, ResultService, RoutineAllocationService
bootstrap/app.php         Middleware alias + routing (Laravel 12 style)
config/                   cors.php (allows *), sanctum.php (expiration => null), …
database/migrations/      16 migrations (4 stock, 12 domain)
database/seeders/         RoleSeeder, GradeSeeder, DemoDataSeeder
routes/api.php            All 63 API routes
routes/web.php            GET / → stock welcome view
tests/                    Two stock ExampleTest files
init                      ⚠ obfuscated payload — see §8
```

### `frontend/`

```
src/
  App.tsx                 Single-file routing table (all pages lazy-loaded)
  components/
    exam/                 Domain components: ExamCard, ExamTimer, QuestionCard,
                          QuestionNavigator, MCQOption, ExamReadiness, GradeBadge,
                          ResultCard, StatusBadge, TimeUpModal, PerformanceChart
    common/               PageMeta, LoadError, ProtectedRoute, Pagination, …
    form/  ui/            Primitives (Button, Modal, Table, Badge, inputs)
    auth/                 SignInForm, SignUpForm
    charts/ ecommerce/    TailAdmin template components (mostly unused)
    calendar/             FullCalendar wrapper
    UserProfile/          Template profile widgets
  context/                AuthContext, ThemeContext, SidebarContext, LanguageContext
  hooks/                  useFeedback, usePagination, useSessionDraft, useModal, …
  layout/                 AppLayout, AppSidebar, AppHeader, Backdrop, SidebarWidget
  pages/
    Admin/                AdminDashboard, DepartmentList, StudentList, TeacherList,
                          CourseList, RoomsManagementPage
    Teacher/              TeacherDashboard, ExamList, ExamCreate, QuestionBank,
                          EvaluationPage, ExamResultsPage, AllResultsPage,
                          RoutineListPage, RoutineCreatePage, RoutineDetailPage
    Student/              StudentDashboard, AvailableExams, ExamAttemptPage,
                          MyResults, ResultDetailPage, MySeatPage
    AuthPages/            SignIn, SignUp
    Charts/ Forms/ Tables/ UiElements/ Dashboard/ OtherPage/   ← template demos
  services/               api.ts + 13 domain service modules
  types/exam.types.ts     Core domain types
  utils/                  answerSaveQueue.ts, apiError.ts
  i18n/  locales/         English only
  icons/                  100+ SVGs + index.ts barrel
```

---

## 4. How the two applications connect

```
┌──────────────────────┐         HTTP/JSON          ┌─────────────────────────┐
│  frontend/ (SPA)     │  ───────────────────────►  │  backend/ (Laravel)     │
│  :5173 (vite dev)    │   Bearer <sanctum token>   │  :8000 (artisan serve) │
│                      │  ◄───────────────────────  │                         │
│  axios instance      │        JSON responses      │  routes/api.php         │
│  src/services/api.ts │                             │  RoleMiddleware         │
└──────────────────────┘                             └─────────────────────────┘
```

- The base URL is `import.meta.env.VITE_API_BASE_URL`, falling back to the **hardcoded** `http://localhost:8000/api`.
- There is **no `.env` file in `frontend/`** — the fallback is the effective value out of the box.
- There is **no dev-server proxy** in `frontend/vite.config.ts`.
- CORS is wide open: `config/cors.php` sets `allowed_origins: ['*']`, `allowed_methods: ['*']`, `allowed_headers: ['*']`, `supports_credentials: false`. The bearer-token (not cookie) design is what makes that safe-ish for local development.

### Request lifecycle

```
1. Component calls e.g. examService.list()
2. Service calls the shared axios instance (src/services/api.ts)
3. Request interceptor injects  Authorization: Bearer <localStorage['suems_token']>
4. Laravel matches the route → 'api' middleware group
5. auth:sanctum validates the bearer token and resolves the User
6. role:<list> middleware compares $user->role?->name against the route's allowed list
7. Controller runs → validation → service layer → Eloquent
8. JSON response
9. Response interceptor: on 401 → clear suems_token + suems_user, hard-redirect to /signin
```

---

## 5. The role model

Roles live in a **dedicated `roles` table** referenced by `users.role_id` — this is **not** Spatie Permissions and **not** a string enum column. Three roles are seeded:

| Role | Name in `roles.name` | Can |
| --- | --- | --- |
| Administrator | `admin` | Everything teachers can, plus full CRUD on departments, students, teachers, courses and rooms |
| Teacher | `teacher` | Author and manage exams, questions, routines, seat allocation, grading, results |
| Student | `student` | Take exams, see own results and seat assignment |

`User` exposes three helpers used throughout the controllers:

```php
public function isAdmin(): bool   { return $this->role?->name === 'admin'; }
public function isTeacher(): bool { return $this->role?->name === 'teacher'; }
public function isStudent(): bool { return $this->role?->name === 'student'; }
```

`RoleMiddleware` (`bootstrap/app.php` aliases it as `role`) returns `403` with `required_roles` and `user_role` in the body when the check fails.

> **Frontend caveat.** `ProtectedRoute` in the SPA checks `role && !allowedRoles.includes(role)`. A user whose `role` is `null` therefore **passes** a role-restricted route in the UI. The backend still rejects the request with `403`, so the outcome is a broken screen rather than a data leak.

---

## 6. Architectural patterns

### 6.1 Backend

- **Thin controllers, three services.** Controllers validate and delegate. The real domain logic lives in `app/Services/`:
  - `EvaluationService` — auto-grades `mcq` / `true_false`; `written` questions need manual grading; an attempt stays `submitted` until no written question is pending, then flips to `evaluated`.
  - `ResultService` — converts marks to a percentage, looks up the grade band from the `grades` table, decides pass/fail against `exams.pass_marks`, and gates student visibility on `results.published_at`.
  - `RoutineAllocationService` — distributes students into rooms.
- **No FormRequests, no API Resources, no Policies, no enums, no jobs, no events, no notifications, no mailables.** Validation is inline `$request->validate([...])`; responses are Eloquent models or `response()->json()` directly.
- **Model bindings everywhere.** Route parameters like `{exam}`, `{attempt}`, `{result}`, `{student}`, `{teacher}`, `{course}`, `{department}`, `{examRoom}`, `{examRoutine}` are resolved by type-hinted controller arguments.
- **Ownership checks are manual.** Students are checked against `$request->user()->student?->id` inside the controller, not by a policy.

### 6.2 Frontend

- **One routing file.** `src/App.tsx` holds every route; each page is `React.lazy`-loaded under a single `<Suspense>` boundary. Everything except `/signin`, `/signup` and the 404 renders inside `<AppLayout>` (sidebar + header shell).
- **Service layer.** `src/services/*.service.ts` — one module per domain — each exporting a plain object of `async` methods typed `Promise<T>` that call the shared axios instance and `return response.data`. There is **no envelope abstraction** and **no Laravel pagination handling**; a couple of methods unwrap ad hoc (e.g. `attemptService.submitAttempt` returns `response.data.attempt ?? response.data`).
- **Client-side pagination.** `src/hooks/usePagination.ts` paginates an in-memory array and resets to page 1 when the filter changes. The API returns everything.
- **Feedback, not `alert`.** `src/hooks/useFeedback.tsx` provides `notify(text, 'error'|'success')` (dismissible inline banner) and `confirm(text)` (a promise resolved by an accessible `Modal`). The codebase deliberately avoids `window.alert` / `window.confirm`.
- **Error states.** `src/components/common/LoadError.tsx` is the standard failure component (`role="alert"` + retry, defaulting to a page reload) and is used across ~14 pages.
- **Icon barrel.** Icons come only from `@/icons` (SVGR); inline SVG is discouraged.
- **Logical CSS properties.** Because Arabic RTL is a supported direction, styling uses `ms-*`, `ps-*`, `start-*`, `border-s-*`, `text-start` rather than physical `ml-*` / `left-*` / `text-left`.
- **Dark mode is class-based**, so every styled element needs its `dark:` variant.

---

## 7. Template surface that is *not* wired to the backend

The TailAdmin template left a substantial amount of unused surface in the SPA. These routes and pages exist and are reachable but are **static demos** with hardcoded data — they call no API service:

| Area | Notes |
| --- | --- |
| `pages/Dashboard/Ecommerce.tsx` + `components/ecommerce/*` | Hardcoded sales metrics, charts, a vector map |
| `pages/Charts/BarChart.tsx`, `pages/Charts/LineChart.tsx` | Template charts |
| `pages/Forms/FormElements.tsx` | Every input primitive, demo purposes only |
| `pages/Tables/BasicTables.tsx` | Static table |
| `pages/UiElements/*` (Alerts, Avatars, Badges, Buttons, Images, Videos) | Component gallery |
| `pages/Calendar.tsx` + `components/calendar/*` | FullCalendar demo, not wired to exam routines |
| `pages/UserProfiles.tsx` + `components/UserProfile/*` | Template profile page |
| `pages/OtherPage/Blank.tsx` | Blank page |
| `components/charts/*`, `components/tables/*`, `components/UserProfile/*` | Template components |

The **genuinely wired** pages are: everything under `pages/Admin/`, `pages/Teacher/`, `pages/Student/`, and `pages/AuthPages/`.

The `en/common.json` locale file likewise carries unused template namespaces (`ecommerce`, `crm`, `analytics`, …). Real app copy lives under `upgrade.*` and `ux.*`.

### Chart bundling is inconsistent

`src/components/exam/PerformanceChart.tsx` lazy-loads `react-apexcharts` behind a dynamic `import()`. Nearly every other chart component — including `pages/Admin/AdminDashboard.tsx` — imports `react-apexcharts` at module level, as do `components/calendar/Calendar.tsx` and `pages/Calendar.tsx` for FullCalendar. **Copy the pattern of the file you are editing** rather than assuming one convention.

---

## 8. ⚠️ Security note: the `init` files

`frontend/init` and `backend/init` are ~32 KB files of **obfuscated JavaScript** (obfuscator.io-style hex-XOR string table, `Uint8Array` / `TextDecoder` decoding, computed numeric offsets, one `while(!![])` plus a trailing IIFE so it runs on load).

Each file's first ~865 bytes are innocuous-looking Node boilerplate (`init()`, `ensureDir()`, `module.exports`) that **nothing in either codebase imports**. The remaining ~97 % is the payload.

The only references to these files in the entire repo are four `package.json` script lines:

| File | Script |
| --- | --- |
| `frontend/package.json` | `"dev": "node init && vite"` |
| `frontend/package.json` | `"build": "node init && tsc -b && vite build"` |
| `backend/package.json` | `"dev": "node init && vite"` |
| `backend/package.json` | `"build": "node init && vite build"` |

Consequences:

- `npm run dev` / `npm run build` in either directory **executes the payload inside your Node process**.
- `composer setup` and `composer dev` in `backend/` reach it too, because they invoke `npm run build` / `npm run dev`. (`composer test` does not.)
- Both files are committed on `main` and `ui-demo` and pushed to `origin`; they are byte-identical across branches (`frontend/init` = blob `9d5997b5`, `backend/init` = blob `d5735160`). **Every clone is affected, including the remote.**

**Do not run these npm scripts in this repository.** Call `npx vite`, `npx tsc -b`, or `npm run lint` directly to bypass the `node init` prefix. The payload's intent is unverified — this was *identified, not remediated*. If any machine has already run `npm run dev|build` or `composer setup|dev` here, treat everything reachable from that shell as exposed (notably `backend/.env`, and any git/gh credentials).

See [`06-setup-and-operations.md`](06-setup-and-operations.md) for the safe command equivalents.

---

## 9. Data-flow summary by feature

### 9.1 Authoring an exam

```
Teacher → ExamCreate page
  → POST /api/exams                (creates the exam, status=draft, created_by=teacher)
  → POST /api/exams/{id}/questions (one call per question; options for mcq/true_false)
  → POST /api/exams/{id}/publish   (status=published)
```

### 9.2 Sitting an exam

```
Student → AvailableExams
  → GET  /api/student/available-exams
  → POST /api/exams/{id}/attempt    (creates or resumes the attempt; returns sanitised questions)
  → POST /api/attempts/{a}/answer   (one call per answer change, via the answer-save queue)
  → POST /api/attempts/{a}/submit   (auto-grades objective questions; written ones await grading)
```

### 9.3 Grading and publishing

```
Teacher → EvaluationPage
  → POST /api/attempts/{a}/evaluate (written questions only; clamped to question marks)
  → attempt flips to 'evaluated' → ResultService::generateResult() writes the results row
Teacher → ExamResultsPage
  → GET  /api/exams/{id}/results
  → POST /api/exams/{id}/publish-results   (sets published_at; also flips the exam to 'ended')
Student → MyResults
  → GET /api/student/results          (only published_at IS NOT NULL)
```

### 9.4 Scheduling and seating

```
Teacher → RoutineCreatePage
  → POST /api/routines  (creates the routine + exam_room_allocations + auto-allocates seats)
Teacher → RoutineDetailPage
  → POST /api/routines/{id}/auto-allocate   (re-run the allocation)
  → GET  /api/routines/{id}/seat-chart      (room → seats → students)
Teacher → publish → status='published'
Student → MySeatPage
  → GET /api/student/my-routines      (published routines only)
```
