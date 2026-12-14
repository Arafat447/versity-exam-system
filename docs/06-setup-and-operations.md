# Setup & Operations

> **Read [`01-overview-and-architecture.md` §8](01-overview-and-architecture.md#8-%EF%B8%8F-security-note-the-init-files) first.**
> The `npm run dev` / `npm run build` scripts in both `frontend/` and `backend/` execute an obfuscated
> payload (`init`). **Never run them in this repository.** Every command below that would normally
> use those scripts has a safe equivalent that bypasses the `node init` prefix.

---

## 1. Prerequisites

| Requirement | Version | Notes |
| --- | --- | --- |
| PHP | `^8.2` | Verified on 8.3.37 |
| Composer | 2.x | |
| MySQL | 8.x | The `versity` database must be created by hand — no migration creates it |
| Node.js | `>= 20.19` or `>= 22.12` | Required by Vite 8 |
| npm | 10+ | |

PHP extensions required by Laravel 12: `pdo`, `mbstring`, `openssl`, `tokenizer`, `xml`, `ctype`, `json`, `bcmath`, `fileinfo`, `curl`. Plus `pdo_mysql` for the runtime database.

---

## 2. Backend setup

```bash
cd backend

composer install

# .env — the checked-in .env already points at MySQL `versity`.
# If starting from .env.example, copy it and switch the DB_* block to mysql.
cp .env.example .env

php artisan key:generate
```

Create the database manually (nothing in the repo does this for you):

```sql
CREATE DATABASE versity CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

Migrate and seed:

```bash
php artisan migrate --seed
```

`DatabaseSeeder` runs, in order: `RoleSeeder` → `GradeSeeder` → `DemoDataSeeder`.

Run the API:

```bash
php artisan serve          # http://localhost:8000
```

Health check: `GET http://localhost:8000/up` returns `200` (the Laravel 12 health route registered in `bootstrap/app.php`).

### ⚠️ `composer setup` and `composer dev` are unsafe here

| Script | What it actually does |
| --- | --- |
| `composer setup` | `composer install` → `artisan key:generate` → `artisan migrate --force` → **`npm install`** → **`npm run build`** ← executes the payload |
| `composer dev` | `npx concurrently … "npm run dev" …` ← executes the payload |

Safe equivalents:

```bash
# instead of composer setup
composer install
php artisan key:generate
php artisan migrate --seed
npm install                 # harmless on its own — the payload is in the script, not in install
# skip `npm run build` entirely: the backend has no server-rendered UI to build

# instead of composer dev
php artisan serve
php artisan queue:listen --tries=1 --timeout=0   # optional
php artisan pail --timeout=0                     # optional
```

`composer test` is safe (it runs `config:clear` + `php artisan test`).

---

## 3. Frontend setup

```bash
cd frontend

npm install
npx vite          # dev server — bypasses the `node init` prefix
```

`npx vite` serves the SPA on the Vite default port (5173). There is **no `.env` file** and **no proxy** in `vite.config.ts`, so the SPA talks to `http://localhost:8000/api` directly (the hardcoded fallback in `src/services/api.ts`).

To point at a different API:

```bash
# create frontend/.env.local
VITE_API_BASE_URL=http://localhost:8000/api
```

### Safe command equivalents

| Unsafe | Safe |
| --- | --- |
| `npm run dev` | `npx vite` |
| `npm run build` | `npx tsc -b && npx vite build` |
| `npm run lint` | `npm run lint` ← already safe, no `node init` prefix |
| `npm run preview` | `npm run preview` ← already safe |

---

## 4. Demo accounts

Seeded by `DemoDataSeeder`. All passwords are **`password123`**.

| Email | Role | Name | Department | Extra |
| --- | --- | --- | --- | --- |
| `admin@versity.edu` | admin | System Admin | — | |
| `teacher@versity.edu` | teacher | Dr. John Smith | CSE | employee `FAC-CSE-001` |
| `sarah.teacher@versity.edu` | teacher | Prof. Sarah Jenkins | EEE | employee `FAC-EEE-002` |
| `student@versity.edu` | student | Alex Johnson | CSE | student id `CSE-2024-001`, batch 2024, sem 4th |
| `maria.student@versity.edu` | student | Maria Davis | CSE | student id `CSE-2024-002`, batch 2024, sem 4th |

Students and teachers created through the admin UI **without an explicit password** fall back to `student123` / `teacher123` respectively (`StudentController::store`, `TeacherController::store`).

The SPA also renders three one-click demo sign-in buttons on the sign-in page (`src/components/auth/SignInForm.tsx`).

### Seeded reference data

- **Departments:** CSE (Computer Science & Engineering), EEE (Electrical & Electronic Engineering), BBA (Business Administration).
- **Courses:** `CSE2205` Database Management Systems (3.0 cr, 4th sem, teacher 1), `CSE3101` Data Structures & Algorithms (3.0 cr, 3rd sem, teacher 1), `EEE2101` Analog Electronics (3.0 cr, 2nd sem, teacher 2).
- **One exam:** "Database Systems Midterm Examination" — `midterm`, 30 total marks, 12 pass marks, 45 minutes, scheduled 2 hours after seeding, status `published`.
- **Four questions:** 2 × MCQ (5 marks), 1 × True/False (5 marks), 1 × Written (15 marks, "Explain the ACID properties").
- **Grades:** the full A+ → F band table from [`02-database-schema.md` §2.10](02-database-schema.md#210-grades-and-results).
- **No exam rooms, routines, attempts, or results** are seeded — those must be created through the UI.

---

## 5. Tests

### Backend

```bash
cd backend
php artisan test                          # all
php artisan test --filter=ExampleTest     # one test
php artisan test tests/Feature/ExampleTest.php
./vendor/bin/pint                          # format
```

`phpunit.xml` forces `APP_ENV=testing`, `DB_CONNECTION=sqlite`, `DB_DATABASE=:memory:`, `CACHE_STORE=array`, `QUEUE_CONNECTION=sync`, `BCRYPT_ROUNDS=4`.

**The suite is effectively empty** — `tests/Feature/ExampleTest.php` asserts `GET /` returns 200, and `tests/Unit/ExampleTest.php` asserts `true === true`. There is **no automated coverage of any domain logic**.

### Frontend

```bash
cd frontend
node --test tests/answerSaveQueue.test.mjs   # the only test
```

There is **no `test` script** in `package.json` and no vitest/jest/Playwright installed.

### Type-checking and linting

```bash
cd frontend
npx tsc -b          # typecheck
npm run lint        # eslint .
```

---

## 6. Environment variables

### `backend/.env` (checked in — treat as sensitive)

| Variable | Current value | Notes |
| --- | --- | --- |
| `APP_KEY` | *(empty in the committed file)* | Run `php artisan key:generate` |
| `APP_ENV` | `local` | |
| `APP_DEBUG` | `true` | **Never enable in production** |
| `APP_URL` | `http://localhost` | |
| `DB_CONNECTION` | `mysql` | |
| `DB_HOST` / `DB_PORT` | `127.0.0.1` / `3306` | |
| `DB_DATABASE` | `versity` | Must exist before migrating |
| `DB_USERNAME` / `DB_PASSWORD` | `root` / *(empty)* | |
| `SESSION_DRIVER` | `database` | Unused in practice (token auth) |
| `CACHE_STORE` / `QUEUE_CONNECTION` | `database` | No jobs are dispatched |
| `MAIL_MAILER` | `log` | No mail is sent |

> `backend/.env` is committed to the repository. Combined with the `init` payload (see §8 of the overview), treat this file as exposed.

### `frontend/.env` — does not exist

The SPA reads `VITE_API_BASE_URL` and falls back to `http://localhost:8000/api`.

### Relevant config files

| File | Setting |
| --- | --- |
| `backend/config/cors.php` | `allowed_origins: ['*']`, `supports_credentials: false` |
| `backend/config/sanctum.php` | `'expiration' => null` → **tokens never expire** |
| `backend/phpunit.xml` | sqlite `:memory:` |

---

## 7. Operational notes

### Token lifecycle

- Login **deletes every prior token** for that user → at most one active token per user. Logging in on a second device invalidates the first.
- Tokens have **no expiry** (`config/sanctum.php` `'expiration' => null`).
- Logout deletes only the *current* token.
- Changing your password does **not** revoke tokens.

### Deploying the frontend

```bash
cd frontend
npx tsc -b
npx vite build          # → frontend/dist
```

`frontend/vite.config.ts` builds with Vite 8's Rolldown bundler and suppresses `EVAL` warnings from `@react-jvectormap`.

The build output is a static SPA. Because the SPA uses `BrowserRouter`-style URLs, the static host must rewrite unknown paths to `index.html`.

### The stray `backend/versity` SQLite file

`backend/versity` is a committed **SQLite** file (~233 KB) whose name matches the MySQL database name. It is **not** what the app loads at runtime — Laravel loads `.env`, which points at MySQL. `backend/database/.gitignore` only ignores `*.sqlite*`, and this file lives in `backend/`, not `backend/database/`, so it is tracked. It contains the seeded demo users and their bcrypt hashes.

### Known stale artifacts

| Artifact | Reality |
| --- | --- |
| `frontend/ux-lint.json` | Looks like configuration but is a saved **ESLint JSON report**; its paths point at a different checkout (`C:\CoWork\versity-exam-system\...`). The real config is `frontend/eslint.config.js`. |
| `DESIGN_REVIEW.md` "Remaining improvements" table | **Out of date.** The high-priority answer-save item is implemented (saving/saved/error status with retry; submit awaits `flush()`), `LoadError` covers the missing error-states item across dashboards/lists/results, `useFeedback` replaced the browser alerts, and routes are already lazy-loaded. The localization item (English-only, translations not registered) and the partial chart bundling item still hold. |
| `backend/README.md` | The stock Laravel readme. |
| `frontend/README.md` | The stock TailAdmin template readme. |
| `frontend/package.json` name | Still `"tailadmin-react"`. |
| `frontend/AGENTS.md` | Says react-router v7; the actual dependency is `^8.3.1`. |
