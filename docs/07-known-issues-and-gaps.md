# Known Issues, Gaps & Caveats

Everything below was verified against the code as of the documentation date. Severity is my assessment, not the maintainers'.

---

## 1. ⚠️ Security: the obfuscated payloads

### 1.1 What is committed

Three files in the repository contain large blocks of obfuscated JavaScript:

| File | Size | Shape |
| --- | --- | --- |
| `frontend/init` | 32,049 bytes | ~865 bytes of innocuous Node boilerplate (`init()`, `ensureDir()`, `module.exports`) followed by ~97 % payload: hex-XOR string table, `Uint8Array`/`TextDecoder` decoding, computed numeric offsets, one `while(!![])`, a trailing IIFE. |
| `backend/init` | ~32 KB | The same pattern. |
| **`frontend/postcss.config.js`** | **31,483 bytes** | A valid ~180-byte PostCSS config (`export default { plugins: { '@tailwindcss/postcss': {} } }`) followed by ~31 KB of obfuscated JavaScript. **This one is not mentioned in the repo's `CLAUDE.md`.** |

All three are **tracked in git** (`git ls-files` confirms `backend/init`, `frontend/init`, `frontend/postcss.config.js`) and therefore pushed to `origin`. The two `init` files are byte-identical across the `main` and `ui-demo` branches (`frontend/init` = blob `9d5997b5`, `backend/init` = blob `d5735160`).

The obfuscated code builds its strings at runtime, so plain-text greps for `child_process`, `execSync`, `eval(`, `fetch(`, `writeFile`, `http://`, `https://` etc. return **zero** hits in `frontend/postcss.config.js` — the sinks are hidden in the decoded string table. Intent cannot be established statically.

### 1.2 How each is triggered

| Vector | Trigger | Executed by |
| --- | --- | --- |
| `node init` | `npm run dev` / `npm run build` in `frontend/` or `backend/`; also `composer setup` and `composer dev` in `backend/` | Node, at script start |
| `frontend/postcss.config.js` | **any Vite invocation that starts the CSS pipeline** | Vite 8.2.2's `vite:css` plugin, at plugin-construction time |

### 1.3 ⚠️ Correction: `npx vite` is **not** a safe workaround

The repo's `CLAUDE.md` states that `npx vite`, `npx tsc -b` and `npm run lint` are safe because they skip the `node init` prefix. That holds for `npx tsc -b` and `npm run lint`, but **not for `npx vite`**.

Verified in `frontend/node_modules/vite/dist/node/chunks/node.js` (Vite 8.2.2):

- Vite bundles `postcss-load-config@6.0.1` (via cosmiconfig) and calls it from `resolvePostcssConfig()`:

  ```js
  const inlineOptions = config.css.postcss;
  if (isObject$1(inlineOptions)) {
    // inline config — the config FILE is never read
  } else {
    const searchPath = typeof inlineOptions === "string" ? inlineOptions : config.root;
    result = (0, import_src.default)({}, searchPath, { stopDir });   // ← loads postcss.config.js
  }
  ```

- `resolvePostcssConfig(config)` is invoked from the `vite:css` plugin's factory:

  ```js
  function cssPlugin(config) {
    ...
    if (config.css.transformer !== "lightningcss") resolvePostcssConfig(config).catch(() => {});
    return { name: "vite:css", ... };
  }
  ```

- cosmiconfig's loader for `postcss.config.js` **imports** the file. Because the file is a valid ES module (`package.json` has `"type": "module"`) whose top-level statements include the obfuscated block, **that block executes as soon as Vite starts** — in dev and in build, regardless of whether any CSS is processed.

So the safe-command table is:

| Command | `frontend/` | `backend/` |
| --- | --- | --- |
| `npx tsc -b` | ✅ safe | n/a |
| `npm run lint` | ✅ safe | n/a |
| `npm run preview` | ✅ safe (serves a prebuilt `dist/`) | n/a |
| `npm install` | ✅ safe | ✅ safe |
| `npx vite` | ❌ **loads `postcss.config.js`** | ✅ safe (no postcss config there) |
| `npx vite build` | ❌ **loads `postcss.config.js`** | ✅ safe (but pointless — no server-rendered UI) |
| `npm run dev` / `npm run build` | ❌ runs `init` | ❌ runs `init` |
| `composer setup` / `composer dev` | n/a | ❌ runs `npm run build` → `init` |

### 1.4 Recommended remediation (not applied)

The least invasive fix for `frontend/` is to give Vite an **inline** PostCSS config, which makes `resolvePostcssConfig` skip the config file entirely:

```ts
// frontend/vite.config.ts
export default defineConfig({
  css: {
    postcss: {
      plugins: {
        '@tailwindcss/postcss': {},
      },
    },
  },
  // ...
});
```

The other options, in order of thoroughness:

1. Delete `frontend/postcss.config.js` and `frontend/init` and `backend/init` from the repository (and add `init` to `.gitignore`). The `init` files have no legitimate function — nothing in either codebase imports them.
2. Rewrite `frontend/postcss.config.js` to contain only the valid PostCSS config.
3. Rotate any credentials that were reachable from a shell where `npm run dev` / `npm run build` / `composer setup` / `composer dev` ran — notably `backend/.env` (which is itself committed) and any git / gh credentials.

### 1.5 Evidence of execution on this machine

`frontend/.tmp/` exists locally (empty, last modified 5 Dec 2026 19:47) and `frontend/init`'s boilerplate creates exactly that directory. The directory is **not** tracked by git. This suggests `init` has been executed on at least this machine at some point.

---

## 2. Backend correctness gaps

| # | Issue | Impact |
| --- | --- | --- |
| 2.1 | **The exam duration is never enforced server-side.** `started_at` is recorded, but `AnswerController::saveAnswer` and `ExamAttemptController::submit` never compare `now` against `started_at + duration_minutes`. | A student who keeps the tab open past the limit can keep saving and submitting. The timer is purely cosmetic on the client. |
| 2.2 | **`saveAnswer` does not validate that the question belongs to the attempt's exam**, nor that `selected_option_id` belongs to that question. | A mismatched pair is accepted and stored. `EvaluationService` would then grade it against the wrong question's marks. |
| 2.3 | **`POST /api/attempts/{attempt}/evaluate` does not check that the caller owns or authored the exam.** | Any teacher or admin can grade any attempt id. |
| 2.4 | **`ExamController::show`'s student branch is unreachable.** The route is behind `role:teacher,admin`, so the `if ($user->isStudent())` projection that strips `is_correct` can never run there. | Harmless today (students use `POST /api/exams/{exam}/attempt`, which does strip it), but the code implies a protection that does not exist on that endpoint. |
| 2.5 | **`POST /api/exams/{exam}/publish-results` also flips the exam status to `ended`.** | Publishing results is not a pure "publish" — it also ends the exam. `unpublish-results` does not revert it, so the exam stays `ended` while its results are hidden. |
| 2.6 | **Re-grading resets `published_at`.** `ResultService::generateResult` is an `updateOrCreate` that sets `published_at` to null unless the exam is already `ended`. | Re-grading an already-published exam (where the exam is not `ended`) silently hides the result from students. |
| 2.7 | **Deleting a department orphans its users.** Deleting a department cascades to `students` and `teachers` rows, but the `users` rows survive — login accounts that can authenticate but have no profile. | Broken accounts with no admin-facing way to see or clean them up. |
| 2.8 | **No exam status auto-transitions.** Nothing advances `published → ongoing → ended` on a schedule. | `scheduled_at` is used only for ordering and for the client's readiness check. |
| 2.9 | **`ExamController::index` ignores `teacher_id`** as a filter (the frontend sends it). | The parameter is accepted and ignored. |
| 2.10 | **`ExamRoutineController::update` does not re-validate `end_time` against `start_time`.** The `after:start_time` rule is applied on create only. | A routine can be updated into an invalid time window. |
| 2.11 | **`ExamRoutineController::store` does not check for duplicate `room_id`s**, although the DB has a unique constraint on `(routine_id, room_id)`. | A duplicate submitted through a non-browser client produces a 500 rather than a validation error. The frontend does check. |
| 2.12 | **`QuestionController::update` deletes and recreates all options** whenever `options` is supplied. | Option `id`s are not stable across an update; any client holding option ids must re-read them. |
| 2.13 | **`RoleMiddleware` returns 401 rather than 403** when there is no authenticated user — but it is always mounted behind `auth:sanctum`, so this branch is unreachable. | Dead code. |
| 2.14 | **`User` casts `password => 'hashed'` while controllers also call `Hash::make`.** | Not a live bug (Laravel's cast calls `Hash::needsRehash` first, so an already-hashed value is stored unchanged), but it is confusing and should be collapsed to one mechanism. |
| 2.15 | **`DatabaseSeeder` uses `WithoutModelEvents`**, but no model observers exist anyway. | Harmless. |
| 2.16 | **`backend/versity` is a committed SQLite file** whose name matches the MySQL database. It is not loaded at runtime, and `backend/database/.gitignore` (which ignores `*.sqlite*`) does not cover it because it lives in `backend/`. | It contains the seeded demo users' bcrypt hashes and is committed to the remote. |

---

## 3. Frontend defects and inconsistencies

| # | Issue | Impact |
| --- | --- | --- |
| 3.1 | **`TeacherList` search/pagination mismatch.** `usePagination(teachers, search + selectedDeptId)` paginates the *unfiltered* array while the table renders `pagination.items`; the text filter is applied to a separate `filteredTeachers` array used only for the empty-state check. | The rows shown can disagree with the search box. (`StudentList` is unaffected — its search is server-side.) |
| 3.2 | **`ProtectedRoute` lets a role-less user through.** The check is `role && !allowedRoles.includes(role)`. | The UI renders a restricted page, then the API returns 403. A broken screen, not a data leak. |
| 3.3 | **`SignUpForm` performs no request.** The `/signup` route is live but the form has no `onSubmit`, no service call, and no `useAuth`. | Dead end. The Google / X buttons are inert. |
| 3.4 | **Five pages bypass the shared page chrome**: `RoomsManagementPage`, `RoutineListPage`, `RoutineCreatePage`, `RoutineDetailPage`, `MySeatPage`. | They render their own `min-h-screen … p-6` shell inside `AppLayout` (double padding), omit `PageMeta` / `PageBreadCrumb`, hand-roll modals instead of using `<Modal>`, and use native `window.confirm` / `window.alert` instead of `useFeedback`. |
| 3.5 | **`ResultDetailPage` nests the `loadError` check inside the `loading` branch.** | A failed load renders "Result not found or not published yet." instead of the standard `<LoadError />` with a retry button. |
| 3.6 | **`ExamCard`'s `onActionClick` prop** is declared in the props interface but never destructured or invoked. | Dead prop. |
| 3.7 | **`GradeScale`** in `types/exam.types.ts` is exported but never used. | Dead type. |
| 3.8 | **`useGoBack`**, `components/UserProfile/*`, `components/header/NotificationDropdown.tsx`, and `layout/SidebarWidget.tsx` are never imported. | Dead template code. |
| 3.9 | **Chart bundling is inconsistent.** `components/exam/PerformanceChart.tsx` lazy-loads `react-apexcharts`; nearly every other chart consumer — including `pages/Admin/AdminDashboard.tsx` — imports it at module level, as do `components/calendar/Calendar.tsx` and `pages/Calendar.tsx` for FullCalendar. | Large browser-only bundles in the initial chunk. Follow the pattern of the file you are editing. |
| 3.10 | **Only English is actually selectable.** `i18n/index.ts` registers only `en`; `i18n/languages.ts` lists only English in `languages[]` (ar/es/de commented out) — but `LanguageContext.AVAILABLE_LANGUAGES` still advertises all four. | `setLanguage('ar')` would show English text with `dir="rtl"`. The `ar`/`es`/`de` JSON files are never loaded. |
| 3.11 | **The `post-login` role redirect is duplicated** in `SignInForm.tsx` and `HomeRedirect.tsx`. | Changing one without the other produces inconsistent behaviour. |
| 3.12 | **The 401 handler is a hard `window.location.href` redirect.** | It bypasses react-router entirely and discards all React state. The interceptor does not clear `AuthContext` in memory — the reload does it. |
| 3.13 | **`RoutineCreatePage` calls `api.get('/exams')` directly** instead of using `examService.getAll()`. | The one place the service layer is bypassed. |
| 3.14 | **No pagination on the backend.** Every list endpoint returns the full collection; the frontend paginates in memory. | Fine at demo scale; will degrade with real datasets. |
| 3.15 | **`ExamCard` is used for students only.** The teacher branch (links to the question bank and evaluation page) exists but no teacher page renders it. | Dead branch. |

---

## 4. Template residue that is unreachable

These files exist on disk but have **no route** in `src/App.tsx` (verified by grepping `App.tsx` for their identifiers). They are pure TailAdmin demos with hardcoded data and call no API service:

`pages/Dashboard/Ecommerce.tsx` (+ `components/ecommerce/*`), `pages/Charts/BarChart.tsx` (+ `components/charts/bar/BarChartOne.tsx`), `pages/Charts/LineChart.tsx` (+ `components/charts/line/LineChartOne.tsx`), `pages/Forms/FormElements.tsx`, `pages/Tables/BasicTables.tsx` (+ `components/tables/BasicTables/BasicTableOne.tsx`), `pages/Calendar.tsx` (+ `components/calendar/*`), `pages/UiElements/*` (Alerts, Avatars, Badges, Buttons, Images, Videos), `pages/OtherPage/Blank.tsx`.

`pages/OtherPage/NotFound.tsx` **is** routed (the `*` fallback) but still carries TailAdmin branding and footer text.

---

## 5. Testing gaps

| Area | State |
| --- | --- |
| Backend | Two stock `ExampleTest` files. `GET /` returns 200; `true === true`. **Zero coverage of any domain logic** — no test for `EvaluationService`, `ResultService`, `RoutineAllocationService`, no auth/role test, no API test. |
| Frontend | One `node:test` file covering `AnswerSaveQueue` (4 cases). **No test script** in `package.json` and no test-runner dependency. |
| E2E | None. No Playwright, Cypress, or equivalent. |

The three services in `app/Services/` contain the entire business logic and are the highest-value target for tests.

---

## 6. Configuration and infrastructure gaps

| # | Gap |
| --- | --- |
| 6.1 | `backend/.env` is **committed to the repository**, containing `DB_USERNAME=root`, an empty `DB_PASSWORD`, and `APP_DEBUG=true`. |
| 6.2 | `APP_KEY` is empty in the committed `.env` — `php artisan key:generate` is required before the app will run. |
| 6.3 | CORS allows `*` origins with `*` methods and headers. Acceptable for local development with bearer tokens, unacceptable for production. |
| 6.4 | Sanctum tokens have **no expiry** (`'expiration' => null`), and login silently revokes every prior token for the user — logging in on a second device invalidates the first. |
| 6.5 | `GET /` returns the stock Laravel welcome page; Laravel does not serve the SPA. |
| 6.6 | `SESSION_DRIVER=database` and `QUEUE_CONNECTION=database` are configured but unused — no jobs are dispatched, and the SPA is token-based. |
| 6.7 | No `SANCTUM_STATEFUL_DOMAINS` is set, and the SPA uses bearer tokens rather than cookies, so `config/sanctum.php`'s stateful-domain list is inert. |
| 6.8 | `frontend/.env` does not exist, so the API base URL is the hardcoded fallback. A `.env.local` would make it configurable. |
| 6.9 | `config/database.php` ships `sqlite`, `mariadb`, `pgsql` and `sqlsrv` connections that are unused. |
| 6.10 | No rate limiting is configured on the login endpoint. |
| 6.11 | `password_reset_tokens` and `sessions` tables exist but there is no password-reset or email-verification flow. |

---

## 7. Stale documentation

| Artifact | Reality |
| --- | --- |
| `frontend/AGENTS.md` | Says react-router v7; the dependency is `^8.3.1`. |
| `DESIGN_REVIEW.md` "Remaining improvements" | **Out of date.** The high-priority answer-save item is implemented (saving/saved/error status with retry, and submit awaits `flush()`); `LoadError` covers the missing error-states item across the dashboards, lists, and results pages; `useFeedback` replaced the browser alerts; routes are already lazy-loaded. The **localization** item (English-only, translations not registered) and the **partial chart bundling** item still hold. |
| `backend/README.md` | The stock Laravel readme. |
| `frontend/README.md` | The stock TailAdmin template readme. |
| `frontend/package.json` | Still named `"tailadmin-react"`, version `2.4.0`. |
| `frontend/ux-lint.json` | Not configuration — a saved **ESLint JSON report** whose paths point at a different checkout (`C:\CoWork\versity-exam-system\…`). The real config is `frontend/eslint.config.js`. |
| `CLAUDE.md` | Its "safe workaround" guidance (`npx vite`) is incomplete — see §1.3. |

---

## 8. Suggested priority order

1. **Remove or neutralise the obfuscated payloads** (§1.4) and rotate exposed credentials. This is the only item that is a genuine security risk.
2. **Enforce the exam duration server-side** (§2.1) — the current timer is decorative.
3. **Validate question/option ownership on `saveAnswer`** (§2.2).
4. **Add tests for the three services** (§5) — they hold all the business logic.
5. **Fix the `TeacherList` search/pagination mismatch** (§3.1).
6. **Bring the five outlier pages onto the shared primitives** (§3.4).
7. **Implement or remove `/signup`** (§3.3).
8. **Finish or drop the localisation work** (§3.10).
