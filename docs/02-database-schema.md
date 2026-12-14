# Database Schema

Reference for the SUEMS (University Exam System) relational schema.

- **Engine / driver:** MySQL 8 via `DB_CONNECTION=mysql` in `backend/.env` (`config/database.php` also ships `sqlite`, `mariadb`, `pgsql`, `sqlsrv` connections).
- **Schema migrations:** `backend/database/migrations/`
- **Runtime note:** the checked-in `backend/.env` points at database `versity` on `127.0.0.1:3306` with user `root` and an empty password. **The `versity` MySQL database is not created by any migration — it must already exist** (`CREATE DATABASE versity;`) before `php artisan migrate` will succeed.
- **Test note:** `backend/phpunit.xml` forces `DB_CONNECTION=sqlite` with `DB_DATABASE=:memory:`, so tests never touch MySQL.
- **Stray artifact:** `backend/versity` is a committed **SQLite** file whose name matches the MySQL database name. It is *not* what the app loads at runtime, and `backend/database/.gitignore` (which only ignores `*.sqlite*`) does not cover it because it lives in `backend/`, not `backend/database/`. It contains the seeded demo users and their bcrypt hashes.

---

## 1. Entity relationship diagram

```mermaid
erDiagram
    roles ||--o{ users : "has"
    users ||--o| students : "profile"
    users ||--o| teachers : "profile"
    users ||--o{ exams : "creates"
    departments ||--o{ students : "enrols"
    departments ||--o{ teachers : "employs"
    departments ||--o{ courses : "offers"
    teachers |o--o{ courses : "teaches"
    teachers ||--o{ courses : "teaches"
    courses ||--o{ exams : "has"
    exams ||--o{ questions : "contains"
    questions ||--o{ question_options : "has"
    exams ||--o{ exam_attempts : "attempted"
    students ||--o{ exam_attempts : "takes"
    exam_attempts ||--o{ answers : "records"
    questions ||--o{ answers : "answered"
    question_options |o--o{ answers : "selected"
    exam_attempts ||--o| results : "graded into"
    students ||--o{ results : "earns"
    exams ||--o{ results : "produces"
    exams ||--o{ exam_routines : "scheduled by"
    exam_routines ||--o{ exam_room_allocations : "assigns"
    exam_rooms ||--o{ exam_room_allocations : "used in"
    exam_room_allocations ||--o{ student_seat_allocations : "seats"
    exam_routines ||--o{ student_seat_allocations : "seats"
    students ||--o{ student_seat_allocations : "seated"
    users ||--o{ personal_access_tokens : "authenticates"

    roles {
        bigint id PK
        varchar name UK
        varchar description
    }
    users {
        bigint id PK
        bigint role_id FK
        varchar name
        varchar email UK
        varchar password
        boolean is_active
    }
    departments {
        bigint id PK
        varchar name
        varchar code UK
        text description
    }
    students {
        bigint id PK
        bigint user_id FK
        bigint department_id FK
        varchar student_id UK
        varchar batch
        varchar semester
    }
    teachers {
        bigint id PK
        bigint user_id FK
        bigint department_id FK
        varchar employee_id UK
        varchar designation
    }
    courses {
        bigint id PK
        bigint department_id FK
        bigint teacher_id FK
        varchar code UK
        varchar name
        decimal credit_hours
        varchar semester
    }
    exams {
        bigint id PK
        bigint course_id FK
        bigint created_by FK
        varchar title
        enum type
        int total_marks
        int pass_marks
        int duration_minutes
        datetime scheduled_at
        enum status
    }
    questions {
        bigint id PK
        bigint exam_id FK
        text question_text
        enum type
        decimal marks
        enum difficulty
        int order
    }
    question_options {
        bigint id PK
        bigint question_id FK
        text option_text
        boolean is_correct
    }
    exam_attempts {
        bigint id PK
        bigint exam_id FK
        bigint student_id FK
        datetime started_at
        datetime submitted_at
        enum status
        decimal total_marks_obtained
    }
    answers {
        bigint id PK
        bigint attempt_id FK
        bigint question_id FK
        bigint selected_option_id FK
        text written_answer
        decimal marks_obtained
        boolean is_correct
        text teacher_feedback
    }
    grades {
        bigint id PK
        decimal min_percentage
        decimal max_percentage
        varchar grade
        decimal grade_point
        varchar description
    }
    results {
        bigint id PK
        bigint attempt_id FK
        bigint student_id FK
        bigint exam_id FK
        decimal total_marks
        decimal obtained_marks
        decimal percentage
        varchar grade
        decimal grade_point
        enum status
        datetime published_at
    }
    exam_rooms {
        bigint id PK
        varchar room_number
        varchar building
        int capacity
        varchar description
    }
    exam_routines {
        bigint id PK
        bigint exam_id FK
        bigint created_by FK
        varchar title
        date exam_date
        time start_time
        time end_time
        varchar venue_building
        text instructions
        enum status
    }
    exam_room_allocations {
        bigint id PK
        bigint routine_id FK
        bigint room_id FK
        int capacity_used
        int sort_order
    }
    student_seat_allocations {
        bigint id PK
        bigint routine_id FK
        bigint room_allocation_id FK
        bigint student_id FK
        varchar seat_number
    }
    personal_access_tokens {
        bigint id PK
        bigint tokenable_id
        varchar tokenable_type
        varchar token UK
        timestamp last_used_at
        timestamp expires_at
    }
```

---

## 2. Table-by-table reference

Types below are the MySQL types Laravel 12 emits. `PK` = primary key, `FK` = foreign key, `UK` = unique.

### 2.1 `roles`

Created by `0001_01_01_000000_create_users_table.php`. Role names are free-form strings; the seeder defines exactly three.

| Column | Type | Null | Notes |
| --- | --- | --- | --- |
| `id` | BIGINT UNSIGNED | no | PK |
| `name` | VARCHAR(255) | no | **UK** — `admin`, `teacher`, `student` |
| `description` | VARCHAR(255) | yes | |
| `created_at` / `updated_at` | TIMESTAMP | yes | |

`App\Models\Role` — `fillable: name, description`; relation `users()`.

---

### 2.2 `users`

| Column | Type | Null | Notes |
| --- | --- | --- | --- |
| `id` | BIGINT UNSIGNED | no | PK |
| `role_id` | BIGINT UNSIGNED | no | FK → `roles.id`, **ON DELETE CASCADE** |
| `name` | VARCHAR(255) | no | |
| `email` | VARCHAR(255) | no | **UK** |
| `email_verified_at` | TIMESTAMP | yes | never set by the app |
| `password` | VARCHAR(255) | no | bcrypt |
| `is_active` | TINYINT(1) | no | default `1`; `0` blocks login with HTTP 403 |
| `remember_token` | VARCHAR(100) | yes | |
| `created_at` / `updated_at` | TIMESTAMP | yes | |

`App\Models\User` extends `Illuminate\Foundation\Auth\User` and uses `HasApiTokens`, `HasFactory`, `Notifiable`.

- `fillable`: `role_id, name, email, password, is_active`
- `hidden`: `password, remember_token`
- `casts`: `email_verified_at => datetime`, `password => hashed`, `is_active => boolean`
- Relations: `role()` (BelongsTo), `student()` (HasOne), `teacher()` (HasOne)
- Helpers: `isAdmin()`, `isTeacher()`, `isStudent()` — each compares `$this->role?->name` against a literal string.

> **Cast + double-hash smell.** `User` casts `password => 'hashed'`, while `AuthController::changePassword`, `StudentController::store/update` and `TeacherController::store/update` also call `Hash::make()` before writing. Laravel's `hashed` cast calls `Hash::needsRehash()` first, so an already-bcrypt value is stored unchanged and the redundancy is **not** a live bug — but it is misleading and should be collapsed to one mechanism.

---

### 2.3 `departments`

| Column | Type | Null | Notes |
| --- | --- | --- | --- |
| `id` | BIGINT UNSIGNED | no | PK |
| `name` | VARCHAR(255) | no | |
| `code` | VARCHAR(255) | no | **UK** |
| `description` | TEXT | yes | |
| `created_at` / `updated_at` | TIMESTAMP | yes | |

Relations: `students()`, `teachers()`, `courses()` (all HasMany).

---

### 2.4 `students`

Profile table, 1:1 with `users`.

| Column | Type | Null | Notes |
| --- | --- | --- | --- |
| `id` | BIGINT UNSIGNED | no | PK |
| `user_id` | BIGINT UNSIGNED | no | FK → `users.id`, **CASCADE** |
| `department_id` | BIGINT UNSIGNED | no | FK → `departments.id`, **CASCADE** |
| `student_id` | VARCHAR(255) | no | **UK** — the academic id, e.g. `CSE-2024-001` |
| `batch` | VARCHAR(255) | no | e.g. `2024` |
| `semester` | VARCHAR(255) | no | e.g. `4th` |
| `created_at` / `updated_at` | TIMESTAMP | yes | |

Relations: `user()`, `department()` (BelongsTo); `attempts()`, `results()` (HasMany).

---

### 2.5 `teachers`

Profile table, 1:1 with `users`.

| Column | Type | Null | Notes |
| --- | --- | --- | --- |
| `id` | BIGINT UNSIGNED | no | PK |
| `user_id` | BIGINT UNSIGNED | no | FK → `users.id`, **CASCADE** |
| `department_id` | BIGINT UNSIGNED | no | FK → `departments.id`, **CASCADE** |
| `employee_id` | VARCHAR(255) | no | **UK** — e.g. `FAC-CSE-001` |
| `designation` | VARCHAR(255) | no | e.g. `Associate Professor` |
| `created_at` / `updated_at` | TIMESTAMP | yes | |

Relations: `user()`, `department()` (BelongsTo); `courses()` (HasMany).

---

### 2.6 `courses`

| Column | Type | Null | Notes |
| --- | --- | --- | --- |
| `id` | BIGINT UNSIGNED | no | PK |
| `department_id` | BIGINT UNSIGNED | no | FK → `departments.id`, **CASCADE** |
| `teacher_id` | BIGINT UNSIGNED | yes | FK → `teachers.id`, **ON DELETE SET NULL** |
| `code` | VARCHAR(255) | no | **UK** — e.g. `CSE2205` |
| `name` | VARCHAR(255) | no | |
| `credit_hours` | DECIMAL(3,1) | no | default `3.0`; validated `0.5 … 10` |
| `semester` | VARCHAR(255) | no | e.g. `4th` |
| `created_at` / `updated_at` | TIMESTAMP | yes | |

Relations: `department()`, `teacher()` (BelongsTo); `exams()` (HasMany).

---

### 2.7 `exams`

| Column | Type | Null | Notes |
| --- | --- | --- | --- |
| `id` | BIGINT UNSIGNED | no | PK |
| `course_id` | BIGINT UNSIGNED | no | FK → `courses.id`, **CASCADE** |
| `created_by` | BIGINT UNSIGNED | no | FK → `users.id`, **CASCADE** — the authoring teacher |
| `title` | VARCHAR(255) | no | |
| `type` | ENUM(`midterm`,`final`,`quiz`,`class_test`) | no | default `midterm` |
| `total_marks` | INT | no | denominator for the percentage |
| `pass_marks` | INT | no | compared against `obtained_marks` for pass/fail |
| `duration_minutes` | INT | no | validated `1 … 300` |
| `scheduled_at` | DATETIME | no | sort key for lists; no server-side enforcement |
| `status` | ENUM(`draft`,`published`,`ongoing`,`ended`) | no | default `draft` |
| `created_at` / `updated_at` | TIMESTAMP | yes | |

Casts: `scheduled_at => datetime`, `duration_minutes/total_marks/pass_marks => integer`.
Relations: `course()`, `creator()` (→ `users.created_by`), `questions()` (HasMany, **ordered by `order` asc**), `attempts()`, `results()`.

**Status lifecycle.** `draft → published → ongoing → ended`. `publish`/`unpublish` on the exam move it between `draft` and `published`. `ended` is set as a side effect of publishing results (`ResultService::publishExamResults`). Nothing in the backend auto-advances `published → ongoing → ended` on a schedule.

---

### 2.8 `questions` and `question_options`

**`questions`**

| Column | Type | Null | Notes |
| --- | --- | --- | --- |
| `id` | BIGINT UNSIGNED | no | PK |
| `exam_id` | BIGINT UNSIGNED | no | FK → `exams.id`, **CASCADE** |
| `question_text` | TEXT | no | |
| `type` | ENUM(`mcq`,`true_false`,`written`) | no | drives auto- vs manual grading |
| `marks` | DECIMAL(5,2) | no | default `1.00`; validated `≥ 0.5` |
| `difficulty` | ENUM(`easy`,`medium`,`hard`) | no | default `medium` |
| `order` | INT | no | default `0`; presentation order |
| `created_at` / `updated_at` | TIMESTAMP | yes | |

**`question_options`**

| Column | Type | Null | Notes |
| --- | --- | --- | --- |
| `id` | BIGINT UNSIGNED | no | PK |
| `question_id` | BIGINT UNSIGNED | no | FK → `questions.id`, **CASCADE** |
| `option_text` | TEXT | no | |
| `is_correct` | TINYINT(1) | no | default `0` — **never sent to students** |
| `created_at` / `updated_at` | TIMESTAMP | yes | |

`is_correct` is stripped from every student-facing payload by selecting only `id, question_id, option_text` (see `ExamController::show`, `ExamAttemptController::startAttempt` and `show`).

---

### 2.9 `exam_attempts` and `answers`

**`exam_attempts`**

| Column | Type | Null | Notes |
| --- | --- | --- | --- |
| `id` | BIGINT UNSIGNED | no | PK |
| `exam_id` | BIGINT UNSIGNED | no | FK → `exams.id`, **CASCADE** |
| `student_id` | BIGINT UNSIGNED | no | FK → `students.id`, **CASCADE** |
| `started_at` | DATETIME | no | the authoritative start of the timer |
| `submitted_at` | DATETIME | yes | set on submit |
| `status` | ENUM(`in_progress`,`submitted`,`evaluated`) | no | default `in_progress` |
| `total_marks_obtained` | DECIMAL(6,2) | no | default `0.00` |
| `created_at` / `updated_at` | TIMESTAMP | yes | |

**Unique:** `exam_attempts (exam_id, student_id)` — one attempt per student per exam, enforced at the database level.

**`answers`**

| Column | Type | Null | Notes |
| --- | --- | --- | --- |
| `id` | BIGINT UNSIGNED | no | PK |
| `attempt_id` | BIGINT UNSIGNED | no | FK → `exam_attempts.id`, **CASCADE** |
| `question_id` | BIGINT UNSIGNED | no | FK → `questions.id`, **CASCADE** |
| `selected_option_id` | BIGINT UNSIGNED | yes | FK → `question_options.id`, **ON DELETE SET NULL** |
| `written_answer` | TEXT | yes | free-text response for `written` questions |
| `marks_obtained` | DECIMAL(5,2) | yes | null ⇒ not yet graded |
| `is_correct` | TINYINT(1) | yes | null ⇒ not yet graded |
| `teacher_feedback` | TEXT | yes | manual grader's note |
| `created_at` / `updated_at` | TIMESTAMP | yes | |

**Unique:** `answers (attempt_id, question_id)` — upsert target used by `AnswerController::saveAnswer`.

---

### 2.10 `grades` and `results`

**`grades`** — the grading scale, seeded by `GradeSeeder`.

| Column | Type | Null | Notes |
| --- | --- | --- | --- |
| `id` | BIGINT UNSIGNED | no | PK |
| `min_percentage` | DECIMAL(5,2) | no | inclusive lower bound |
| `max_percentage` | DECIMAL(5,2) | no | inclusive upper bound |
| `grade` | VARCHAR(5) | no | e.g. `A+` |
| `grade_point` | DECIMAL(3,2) | no | e.g. `4.00` |
| `description` | VARCHAR(255) | yes | |
| `created_at` / `updated_at` | TIMESTAMP | yes | |

Seeded scale:

| Grade | Range | Point | Description |
| --- | --- | --- | --- |
| A+ | 80.00 – 100.00 | 4.00 | Outstanding |
| A | 75.00 – 79.99 | 3.75 | Excellent |
| A- | 70.00 – 74.99 | 3.50 | Very Good |
| B+ | 65.00 – 69.99 | 3.25 | Good |
| B | 60.00 – 64.99 | 3.00 | Satisfactory |
| B- | 55.00 – 59.99 | 2.75 | Above Average |
| C+ | 50.00 – 54.99 | 2.50 | Average |
| C | 45.00 – 49.99 | 2.25 | Below Average |
| D | 40.00 – 44.99 | 2.00 | Pass |
| F | 0.00 – 39.99 | 0.00 | Fail |

`ResultService::generateResult` looks up the grade with `min_percentage <= percentage <= max_percentage`; **if no row matches, it falls back to grade `F` / `0.00`.**

**`results`**

| Column | Type | Null | Notes |
| --- | --- | --- | --- |
| `id` | BIGINT UNSIGNED | no | PK |
| `attempt_id` | BIGINT UNSIGNED | no | FK → `exam_attempts.id`, **CASCADE** — **UK** |
| `student_id` | BIGINT UNSIGNED | no | FK → `students.id`, **CASCADE** |
| `exam_id` | BIGINT UNSIGNED | no | FK → `exams.id`, **CASCADE** |
| `total_marks` | DECIMAL(6,2) | no | snapshot of `exams.total_marks` at grading time |
| `obtained_marks` | DECIMAL(6,2) | no | snapshot of `attempt.total_marks_obtained` |
| `percentage` | DECIMAL(5,2) | no | `obtained / total * 100`, rounded to 2 dp |
| `grade` | VARCHAR(5) | no | |
| `grade_point` | DECIMAL(3,2) | no | |
| `status` | ENUM(`pass`,`fail`) | no | `obtained_marks >= exam.pass_marks` ⇒ `pass` |
| `published_at` | DATETIME | yes | **null ⇒ invisible to students** |
| `created_at` / `updated_at` | TIMESTAMP | yes | |

**Unique:** `results (attempt_id)` — one result per attempt.

---

### 2.11 `exam_rooms`, `exam_routines`, `exam_room_allocations`, `student_seat_allocations`

**`exam_rooms`** — the venue master list.

| Column | Type | Null | Notes |
| --- | --- | --- | --- |
| `id` | BIGINT UNSIGNED | no | PK |
| `room_number` | VARCHAR(255) | no | **UK** (enforced by app validation, not by a DB index) |
| `building` | VARCHAR(255) | yes | |
| `capacity` | INT | no | validated `1 … 500` |
| `description` | VARCHAR(255) | yes | |
| `created_at` / `updated_at` | TIMESTAMP | yes | |

**`exam_routines`** — a dated sitting of an exam.

| Column | Type | Null | Notes |
| --- | --- | --- | --- |
| `id` | BIGINT UNSIGNED | no | PK |
| `exam_id` | BIGINT UNSIGNED | no | FK → `exams.id`, **CASCADE** |
| `created_by` | BIGINT UNSIGNED | no | FK → `users.id`, **CASCADE** |
| `title` | VARCHAR(255) | no | |
| `exam_date` | DATE | no | |
| `start_time` | TIME | no | validated `H:i` |
| `end_time` | TIME | no | validated `H:i` and `after:start_time` on create |
| `venue_building` | VARCHAR(255) | yes | |
| `instructions` | TEXT | yes | |
| `status` | ENUM(`draft`,`published`) | no | default `draft` |
| `created_at` / `updated_at` | TIMESTAMP | yes | |

**`exam_room_allocations`** — how many students a routine puts in each room.

| Column | Type | Null | Notes |
| --- | --- | --- | --- |
| `id` | BIGINT UNSIGNED | no | PK |
| `routine_id` | BIGINT UNSIGNED | no | FK → `exam_routines.id`, **CASCADE** |
| `room_id` | BIGINT UNSIGNED | no | FK → `exam_rooms.id`, **CASCADE** |
| `capacity_used` | INT | no | seats to fill in this room for this routine |
| `sort_order` | INT | no | default `0`; fill order across rooms |
| `created_at` / `updated_at` | TIMESTAMP | yes | |

**Unique:** `(routine_id, room_id)`.

**`student_seat_allocations`** — the resulting seat map.

| Column | Type | Null | Notes |
| --- | --- | --- | --- |
| `id` | BIGINT UNSIGNED | no | PK |
| `routine_id` | BIGINT UNSIGNED | no | FK → `exam_routines.id`, **CASCADE** |
| `room_allocation_id` | BIGINT UNSIGNED | no | FK → `exam_room_allocations.id`, **CASCADE** |
| `student_id` | BIGINT UNSIGNED | no | FK → `students.id`, **CASCADE** |
| `seat_number` | VARCHAR(255) | yes | written as the string `"1"`, `"2"`, … |
| `created_at` / `updated_at` | TIMESTAMP | yes | |

**Unique:** `(routine_id, student_id)` — a student gets at most one seat per routine.

---

### 2.12 `personal_access_tokens` (Sanctum)

| Column | Type | Null | Notes |
| --- | --- | --- | --- |
| `id` | BIGINT UNSIGNED | no | PK |
| `tokenable_id` | BIGINT UNSIGNED | no | polymorphic → `users.id` |
| `tokenable_type` | VARCHAR(255) | no | polymorphic |
| `name` | TEXT | no | always `suems_auth_token` |
| `token` | VARCHAR(64) | no | **UK** — the hashed token |
| `abilities` | TEXT | yes | unused |
| `last_used_at` | TIMESTAMP | yes | |
| `expires_at` | TIMESTAMP | yes | indexed; **never set** — tokens do not expire |
| `created_at` / `updated_at` | TIMESTAMP | yes | |

`config/sanctum.php` sets `'expiration' => null`, confirming non-expiring tokens.

---

### 2.13 Framework tables

Created by the stock Laravel migrations and untouched by the domain:

| Table | Purpose |
| --- | --- |
| `migrations` | migration ledger |
| `password_reset_tokens` | present but unused (no reset endpoint) |
| `sessions` | `SESSION_DRIVER=database` in `.env`; the SPA is token-based, so this is unused in practice |
| `cache` | `CACHE_STORE=database` |
| `jobs`, `job_batches`, `failed_jobs` | `QUEUE_CONNECTION=database`; no jobs are dispatched by the app |

---

## 3. Cross-table invariants worth knowing

1. **One attempt per student per exam** — `exam_attempts (exam_id, student_id)` is unique. `ExamAttemptController::startAttempt` relies on this to resume an in-progress attempt and refuses to create a second one.
2. **One answer row per question per attempt** — `answers (attempt_id, question_id)` is unique; `saveAnswer` uses `updateOrCreate`.
3. **One result per attempt** — `results (attempt_id)` is unique; `ResultService::generateResult` uses `updateOrCreate`, so re-grading overwrites the same row (and resets `published_at` to null unless the exam is already `ended`).
4. **Published results are the student visibility gate.** `published_at IS NULL` ⇒ the student sees nothing: `ResultController::studentResults` filters on `whereNotNull('published_at')`, `ResultController::show` returns HTTP 400, and `DashboardController::studentStats` counts only published results.
5. **`is_correct` never reaches a student.** Three separate `select()` projections strip it.
6. **Seat allocation is derived state.** `student_seat_allocations` is wiped and regenerated by `RoutineAllocationService::allocate()` every time a routine's rooms change, or when `auto-allocate` is called explicitly.
7. **Grades are matched by percentage band.** The band lookup is a range query, not an exact match, and falls back to `F` / `0.00` when nothing matches.
