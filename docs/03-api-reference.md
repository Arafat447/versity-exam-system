# API Reference

Complete reference for the SUEMS JSON API.

- **Base URL:** `http://localhost:8000/api` (Laravel default `php artisan serve`). The SPA reads `import.meta.env.VITE_API_BASE_URL` and falls back to that hardcoded value.
- **Prefix:** `/api` — there is **no version segment**. Controllers are flat in `app/Http/Controllers/Api/`.
- **Content type:** `application/json` on both request and response (`Accept: application/json`).
- **Auth:** Laravel Sanctum personal access tokens, sent as `Authorization: Bearer <token>`.
- **CORS:** `config/cors.php` allows `*` origins, `*` methods, `*` headers, `supports_credentials = false` — hence the bearer-token (not cookie) approach.
- **Route count:** 63 API routes across 4 middleware tiers.

---

## 1. Conventions

### 1.1 Authentication

`POST /api/login` returns a plain-text token (`plainTextToken`). It is sent back as a bearer token on every subsequent request:

```
Authorization: Bearer 1|xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
```

Tokens are created with the name `suems_auth_token`. **Login deletes all of the user's existing tokens first** — there is at most one active token per user. `config/sanctum.php` sets `'expiration' => null`, so **tokens never expire**; they are only removed by logout, by a subsequent login, or by deleting the user.

### 1.2 Middleware tiers

| Tier | Meaning |
| --- | --- |
| `public` | No authentication |
| `auth:sanctum` | Any authenticated user, any role |
| `role:admin` | Admin only |
| `role:teacher,admin` | Teacher **or** admin |
| `role:student` | Student only |

`App\Http\Middleware\RoleMiddleware` (aliased `role` in `bootstrap/app.php`) resolves `$request->user()->role?->name` and compares it against the route's allowed list.

### 1.3 Error shapes

| Status | When | Body |
| --- | --- | --- |
| **401** | Missing / invalid / expired bearer token, or `RoleMiddleware` reached without a user | `{"message": "Unauthenticated."}` |
| **403** | Authenticated but the role check failed | `{"message": "Access denied. You do not have permission to access this resource.", "required_roles": ["admin"], "user_role": "student"}` |
| **403** | Account deactivated | `{"message": "Your account is deactivated. Please contact the administrator."}` |
| **403** | Student touching another student's attempt/result | `{"message": "Unauthorized."}` |
| **400** | Business-rule violation (see each endpoint) | `{"message": "..."}` |
| **404** | Model binding failure (e.g. `GET /api/exams/999`) | Laravel's default JSON 404 |
| **422** | Validation failure | `{"message": "<first error>", "errors": {"<field>": ["<msg>", ...]}}` |

The frontend flattens the 422 body with `src/utils/apiError.ts` → `apiError(error, fallback)` (newline-joined `errors` record, falling back to `response.data.message`) and `validationErrors(error)` (a `Record<field, string>`).

> **Duplicate route registration.** Two routes are declared twice with the same method + URI: `GET /api/courses` (+ `/api/courses/{course}`) and `GET /api/rooms`. Laravel's `RouteCollection` keys by `method + uri`, so the **last** registration wins. In `routes/api.php` the teacher group's `GET /courses`, `GET /courses/{course}` and `GET /rooms` are declared *after* the admin `apiResource`s, so the effective middleware for those three GETs is `role:teacher,admin` — which is the intended behaviour (teachers need to read courses and rooms). The admin `apiResource`'s own `index`/`show` entries are shadowed but resolve to the same controller actions, so there is no behavioural difference. Confirmed against `php artisan route:list`.

### 1.4 Response conventions

- Most endpoints return a **bare JSON array or model**, not an envelope. There are no API Resources.
- There is **no pagination**. Every list endpoint returns the full collection; the frontend paginates client-side (`src/hooks/usePagination.ts`).
- Timestamps are ISO-8601 strings; decimals are returned as JSON numbers.
- Collections are returned as top-level arrays (not wrapped in a `data` key), so the frontend services return `response.data` directly.

---

## 2. Public endpoints

### `POST /api/login`

Authenticate and receive a token.

**Request**

```json
{ "email": "student@versity.edu", "password": "password123" }
```

| Field | Rules |
| --- | --- |
| `email` | required, `email` |
| `password` | required, string |

**Response `200`**

```json
{
  "message": "Login successful",
  "token": "1|xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx",
  "user": {
    "id": 3,
    "role_id": 3,
    "name": "Alex Johnson",
    "email": "student@versity.edu",
    "email_verified_at": null,
    "is_active": true,
    "created_at": "2026-09-23T10:00:00.000000Z",
    "updated_at": "2026-09-23T10:00:00.000000Z",
    "role": { "id": 3, "name": "student", "description": "University Student" },
    "student": {
      "id": 1, "user_id": 3, "department_id": 1,
      "student_id": "CSE-2024-001", "batch": "2024", "semester": "4th"
    },
    "teacher": null
  },
  "role": "student"
}
```

`user` is eager-loaded with `role`, `student.department`, `teacher.department`. `password` and `remember_token` are hidden by the model's `$hidden`.

**Errors**

- `422` — bad credentials → `errors.email = ["The provided credentials do not match our records."]`
- `403` — `is_active === false`

**Side effect:** `$user->tokens()->delete()` — every prior token for that user is destroyed.

---

## 3. Authenticated endpoints (any role)

### `POST /api/logout`

Deletes the caller's current access token.

**Response `200`** → `{"message": "Successfully logged out"}`

### `GET /api/me`

Re-validates the stored token. Used by the SPA on mount to restore a session.

**Response `200`** → `{"user": { ...same shape as login's user... }}`

### `PUT /api/profile`

| Field | Rules |
| --- | --- |
| `name` | sometimes, string, max 255 |
| `email` | sometimes, email, unique against `users.email` excluding self |

**Response `200`** → `{"message": "Profile updated successfully", "user": {...}}`

### `POST /api/change-password`

| Field | Rules |
| --- | --- |
| `current_password` | required, string |
| `password` | required, string, min 6, **confirmed** (requires `password_confirmation`) |
| `password_confirmation` | required (implied by `confirmed`) |

**Response `200`** → `{"message": "Password changed successfully."}`

**Errors** — `422` with `errors.current_password = ["The provided current password does not match our records."]` if the current password is wrong.

> The token is **not** revoked on password change.

---

## 4. Admin endpoints (`role:admin`)

### `GET /api/admin/dashboard-stats`

```json
{
  "total_students": 2,
  "total_teachers": 2,
  "total_departments": 3,
  "total_courses": 3,
  "total_exams": 1,
  "recent_exams": [ { "id": 1, "title": "...", "course": {...}, "creator": {...} } ],
  "department_stats": [
    { "name": "Computer Science & Engineering", "code": "CSE", "students": 2, "courses": 2 }
  ]
}
```

`recent_exams` = the 5 newest exams (ordered by `id` desc) with `course` and `creator` loaded. `department_stats` = one row per department with `students_count` and `courses_count`.

---

### `GET /api/departments`

All departments ordered by `name`, each with `students_count`, `teachers_count`, `courses_count`.

### `POST /api/departments` → `201`

| Field | Rules |
| --- | --- |
| `name` | required, string, max 255 |
| `code` | required, string, max 50, unique in `departments` |
| `description` | nullable, string |

### `GET /api/departments/{department}`

Loads `courses.teacher.user` and `teachers.user`, plus the three counts.

### `PUT /api/departments/{department}`

All fields optional; `code` uniqueness is checked excluding self.

### `DELETE /api/departments/{department}`

→ `{"message": "Department deleted successfully"}`

> **Cascade warning:** deleting a department cascades to `students`, `teachers`, `courses`, and therefore to `users`? — no: `users` are deleted only by `StudentController::destroy` / `TeacherController::destroy`. But deleting a department **does** cascade-delete its students and teachers rows, which orphans their `users` rows (the `users → students` FK cascades in the *other* direction, i.e. deleting a user deletes the student row). In practice, deleting a department silently destroys its student/teacher profile rows while leaving the login accounts alive and broken.

---

### `GET /api/students`

Optional filters: `department_id`, `batch`, `search`.

`search` matches (LIKE `%term%`) against `students.student_id` **or** the related user's `name` **or** the user's `email`.

Returns students ordered by `id` desc, each with `user` and `department` loaded.

### `POST /api/students` → `201`

| Field | Rules |
| --- | --- |
| `name` | required, string, max 255 |
| `email` | required, email, unique in `users` |
| `password` | nullable, string, min 6 — **defaults to `student123`** |
| `department_id` | required, exists in `departments` |
| `student_id` | required, string, unique in `students` |
| `batch` | required, string, max 50 |
| `semester` | required, string, max 50 |

Runs in a DB transaction: creates a `User` with the `student` role, then the `Student` profile. Response is the `Student` model with `user` and `department` loaded.

### `GET /api/students/{student}`

Loads `user`, `department`, `attempts.exam.course`, `results.exam`.

### `PUT /api/students/{student}`

Every field optional. `name`/`email`/`password` write through to the related `User`; `department_id`/`student_id`/`batch`/`semester` write to the `Student` row. Both halves run in one transaction.

### `DELETE /api/students/{student}`

Deletes the `Student` row (cascading their attempts, answers, results and seat allocations) **and** the related `User` row.

→ `{"message": "Student deleted successfully"}`

---

### `GET /api/teachers`

Optional filter: `department_id`. Returns teachers ordered by `id` desc with `user`, `department`, `courses`.

### `POST /api/teachers` → `201`

| Field | Rules |
| --- | --- |
| `name` | required, string, max 255 |
| `email` | required, email, unique in `users` |
| `password` | nullable, string, min 6 — **defaults to `teacher123`** |
| `department_id` | required, exists in `departments` |
| `employee_id` | required, string, unique in `teachers` |
| `designation` | required, string, max 100 |

### `GET /api/teachers/{teacher}`

Loads `user`, `department`, `courses.exams`.

### `PUT /api/teachers/{teacher}` / `DELETE /api/teachers/{teacher}`

Same transactional pattern as students. Delete removes both the teacher profile and the user account.

---

### `GET /api/courses`

Optional filters: `department_id`, `teacher_id`. Loads `department`, `teacher.user`, and `exams_count`. Ordered by `name`.

### `POST /api/courses` → `201`

| Field | Rules |
| --- | --- |
| `department_id` | required, exists in `departments` |
| `teacher_id` | nullable, exists in `teachers` |
| `code` | required, string, max 50, unique in `courses` |
| `name` | required, string, max 255 |
| `credit_hours` | required, numeric, 0.5 – 10 |
| `semester` | required, string, max 50 |

### `GET /api/courses/{course}` → `PUT` → `DELETE`

`show` loads `department`, `teacher.user`, `exams.creator` and counts `exams`.
`DELETE` → `{"message": "Course deleted successfully"}` (cascades to `exams`, and from there to `questions`, `exam_attempts`, `results`, `exam_routines`).

---

### `GET /api/rooms`

All rooms ordered by `room_number`. **Accessible to teachers too** (see §1.3).

### `POST /api/rooms` → `201`

| Field | Rules |
| --- | --- |
| `room_number` | required, string, max 50, unique in `exam_rooms` |
| `building` | nullable, string, max 100 |
| `capacity` | required, integer, 1 – 500 |
| `description` | nullable, string, max 255 |

### `GET /api/rooms/{examRoom}` → `PUT` → `DELETE`

Straight CRUD. Delete → `{"message": "Room deleted successfully."}` (cascades to `exam_room_allocations`, and from there to seat allocations).

---

## 5. Teacher and admin endpoints (`role:teacher,admin`)

### `GET /api/teacher/dashboard-stats`

Scoped to exams the caller **created**.

```json
{
  "total_exams": 3,
  "active_exams": 1,
  "total_students_participated": 12,
  "average_marks": 68.42,
  "highest_marks": 28.00,
  "pending_evaluations": 2,
  "recent_exams": [ { "id": 3, "title": "...", "course": {...}, "questions_count": 10, "attempts_count": 12 } ]
}
```

- `active_exams` — count of the teacher's exams in `published` or `ongoing`.
- `total_students_participated` — distinct students across the teacher's exams whose attempt status is **not** `in_progress`.
- `average_marks` / `highest_marks` — over the `results` rows of the teacher's exams (average is a *percentage*; highest is raw *obtained marks*).
- `pending_evaluations` — attempts still in `submitted` status (i.e. written questions awaiting manual grading).

---

### `GET /api/courses` and `GET /api/courses/{course}`

As in §4, but reachable by teachers.

---

### `GET /api/exams`

Optional filters: `course_id`, `status`, and `my_exams`.

**Teacher scoping:** if the caller is a teacher, the query is forced to `created_by = <teacher id>` — the `my_exams` parameter is effectively a no-op for teachers. An admin with `my_exams` set is *not* scoped (the `!$user->isAdmin()` branch means the admin check passes only for admins), so admins see every exam.

Loads `course.department`, `creator`; counts `questions` and `attempts`. Ordered by `scheduled_at` desc.

### `POST /api/exams` → `201`

| Field | Rules |
| --- | --- |
| `course_id` | required, exists in `courses` |
| `title` | required, string, max 255 |
| `type` | required, one of `midterm`, `final`, `quiz`, `class_test` |
| `total_marks` | required, integer, min 1 |
| `pass_marks` | required, integer, min 1, **lte `total_marks`** |
| `duration_minutes` | required, integer, 1 – 300 |
| `scheduled_at` | required, date |
| `status` | nullable, `draft` or `published` — defaults to `draft` |

`created_by` is always the authenticated user.

### `GET /api/exams/{exam}`

Loads `course.department`, `creator`, `questions` (ordered by `order` asc) with `questions.options`, `attempts.student.user`, `results`; counts `questions` and `attempts`.

> This route sits behind `role:teacher,admin`, so `ExamController::show`'s `if ($user->isStudent())` branch (which strips `is_correct`) **cannot be reached** on this endpoint — students get their sanitised exam through `POST /api/exams/{exam}/attempt` instead.

### `PUT /api/exams/{exam}`

All fields optional. `status` may be any of `draft`, `published`, `ongoing`, `ended` here (broader than `store`, which only accepts `draft`/`published`).

### `DELETE /api/exams/{exam}`

→ `{"message": "Exam deleted successfully"}`. Cascades to questions, options, attempts, answers, results and routines.

### `POST /api/exams/{exam}/publish`

Sets `status = 'published'`. → `{"message": "Exam published successfully", "exam": {...}}`

### `POST /api/exams/{exam}/unpublish`

Sets `status = 'draft'`. → `{"message": "Exam moved to draft", "exam": {...}}`

---

### `GET /api/exams/{exam}/questions`

The exam's questions ordered by `order` asc, each with its `options` (including `is_correct` — staff-only).

### `POST /api/exams/{exam}/questions` → `201`

| Field | Rules |
| --- | --- |
| `question_text` | required, string |
| `type` | required, one of `mcq`, `true_false`, `written` |
| `marks` | required, numeric, min 0.5 |
| `difficulty` | required, one of `easy`, `medium`, `hard` |
| `order` | nullable, integer — defaults to `count + 1` |
| `options` | **required_if** `type` is `mcq` or `true_false`; array |
| `options.*.option_text` | required_if `type` is `mcq`/`true_false` |
| `options.*.is_correct` | required_if `type` is `mcq`/`true_false` |

Options are only persisted for `mcq` / `true_false`; a `written` question stores no options. The whole write runs in a transaction.

### `PUT /api/questions/{question}`

All fields optional. **If `options` is present, every existing option for the question is deleted and the supplied list is recreated.** This is a destructive replace, so option `id`s are not stable across an update.

### `DELETE /api/questions/{question}`

→ `{"message": "Question deleted successfully"}`. Cascades to that question's `answers` (and `selected_option_id` references are nulled).

---

### `POST /api/attempts/{attempt}/evaluate`

Manually grade the written questions of one attempt.

**Request**

```json
{
  "evaluations": [
    { "question_id": 4, "marks_obtained": 12, "feedback": "Good structure, expand on isolation." }
  ]
}
```

| Field | Rules |
| --- | --- |
| `evaluations` | required, array |
| `evaluations.*.question_id` | required, exists in `questions` |
| `evaluations.*.marks_obtained` | required, numeric, min 0 |
| `evaluations.*.feedback` | nullable, string |

**Behaviour** (`EvaluationService::gradeWrittenQuestions`):

1. Only questions of type `written` are graded; `mcq`/`true_false` entries in the payload are **silently ignored**.
2. `marks_obtained` is clamped to the question's `marks`.
3. `is_correct` is derived as `marks_obtained >= (question.marks / 2)` — i.e. half marks counts as correct.
4. `teacher_feedback` is stored on the answer.
5. `attempt.total_marks_obtained` is recomputed as the sum of all answer marks.
6. If **every** written question now has a non-null `marks_obtained`, the attempt becomes `evaluated` and `ResultService::generateResult()` runs. Otherwise it stays `submitted`.

**Response `200`**

```json
{
  "message": "Written questions evaluated successfully",
  "attempt": { "id": 1, "status": "evaluated", "total_marks_obtained": 22, "student": {...}, "exam": {...}, "answers": [...], "result": {...} }
}
```

> The endpoint does **not** verify that the caller owns or created the exam — any teacher or admin can grade any attempt id.

---

### `GET /api/exams/{exam}/results`

Every result for the exam, ordered by `obtained_marks` desc, each with `student.user`, `student.department` and `attempt`.

### `POST /api/exams/{exam}/publish-results`

`ResultService::publishExamResults` — sets `published_at = now()` on **all** results of the exam, **and flips the exam's status to `ended`**.

→ `{"message": "Exam results published successfully.", "published_count": 12}`

### `POST /api/exams/{exam}/unpublish-results`

Sets `published_at = null` on all results of the exam. Does **not** change the exam status back.

→ `{"message": "Exam results unpublished successfully.", "unpublished_count": 12}`

---

### `GET /api/rooms`

As in §4 — the room master list, readable by teachers.

---

### `GET /api/routines`

Optional filter: `exam_id`.

Loads `exam.course.department`, `creator`, `roomAllocations.room`; counts `seatAllocations`. **Teachers only see routines they created** (`created_by = <teacher id>`); admins see all. Ordered by `exam_date` desc.

### `POST /api/routines` → `201`

| Field | Rules |
| --- | --- |
| `exam_id` | required, exists in `exams` |
| `title` | required, string, max 255 |
| `exam_date` | required, date |
| `start_time` | required, `H:i` |
| `end_time` | required, `H:i`, **after `start_time`** |
| `venue_building` | nullable, string, max 100 |
| `instructions` | nullable, string |
| `rooms` | required, array, min 1 |
| `rooms.*.room_id` | required, exists in `exam_rooms` |
| `rooms.*.capacity_used` | required, integer, min 1 |

**Side effects (in order):**

1. The routine row is created with `created_by = <caller>` and `status = 'draft'`.
2. One `exam_room_allocations` row per entry in `rooms`, with `sort_order` = the array index.
3. `RoutineAllocationService::allocate()` runs immediately, which **deletes any existing seat allocations for this routine** and regenerates them.

### `GET /api/routines/{examRoutine}`

Loads `exam.course.department`, `creator`, `roomAllocations.room`, and `roomAllocations.seatAllocations.student.user`; counts `seatAllocations`.

### `PUT /api/routines/{examRoutine}`

All fields optional. **If `rooms` is supplied**, the existing `exam_room_allocations` for the routine are deleted, the new set is created with `sort_order` = array index, and `allocate()` re-runs (wiping and regenerating seat allocations). If `rooms` is omitted, nothing is re-allocated.

`end_time` is *not* re-validated against `start_time` on update.

### `DELETE /api/routines/{examRoutine}`

→ `{"message": "Routine deleted successfully."}`. Cascades to room allocations and seat allocations.

### `POST /api/routines/{examRoutine}/publish` / `unpublish`

Toggle `status` between `published` and `draft`.

→ `{"message": "Routine published successfully.", "routine": {...}}` / `{"message": "Routine moved to draft.", "routine": {...}}`

### `POST /api/routines/{examRoutine}/auto-allocate`

Re-runs the allocation algorithm by hand.

→ `{"allocated": 12, "total_students": 14, "message": "Allocated 12 of 14 students."}`

### `GET /api/routines/{examRoutine}/seat-chart`

Loads `exam.course.department` and `roomAllocations` (ordered by `sort_order` asc) with `room` and `seatAllocations.student.user`.

---

## 6. Student endpoints (`role:student`)

### `GET /api/student/dashboard-stats`

```json
{
  "upcoming_exams_count": 2,
  "completed_exams_count": 1,
  "average_gpa": 3.50,
  "passed_exams": 1,
  "upcoming_exams": [ ... ],
  "recent_results": [ ... ],
  "subject_performance": [ { "subject": "CSE2205", "marks_percentage": 73.33 } ]
}
```

- `upcoming_exams` — exams of the student's department courses in `published`/`ongoing` status where the student has **no** completed attempt, ordered by `scheduled_at` asc; the array is capped at 5 (the `upcoming_exams_count` is the uncapped total).
- `recent_results` — the student's **published** results only (`published_at IS NOT NULL`), newest first, capped at 5. `completed_exams_count` counts only published results.
- `average_gpa` — mean `grade_point` over published results.
- `passed_exams` — count of published results with `status = 'pass'`.
- `subject_performance` — one entry per published result: the course code and the percentage.

### `GET /api/student/available-exams`

Exams of the student's department courses with status in `published`, `ongoing` **or `ended`**, ordered by `scheduled_at` asc, each with `course.department`, `course.teacher.user`, and the student's own `attempts` (eager-loaded with a `where student_id = <student>` constraint, so `attempts` contains at most the student's own attempt).

> The SPA uses this to show Start / Resume / View-result affordances per card.

### `POST /api/exams/{exam}/attempt`

Start — or resume — the student's attempt.

**Behaviour**

1. `403` if the caller has no `students` profile → `{"message": "Student profile not found."}`.
2. `400` if `exam.status === 'draft'` → `{"message": "This exam is not published yet."}`.
3. Looks for an existing attempt for `(exam, student)`.
   - Found and `status !== 'in_progress'` → `400` `{"message": "You have already submitted this exam.", "attempt": {...}}`.
   - Found and `in_progress` → **resumed** (no new row).
   - Not found → creates one with `started_at = now()`, `status = 'in_progress'`, `total_marks_obtained = 0`.

**Response `200`** — the attempt with:

- `exam.course.department`
- `exam.questions` ordered by `order` asc
- `exam.questions.options` projected to **`id`, `question_id`, `option_text` only** — `is_correct` is never sent to a student
- `answers` (already saved answers, so the SPA can restore state)

### `POST /attempts/{attempt}/answer`

Save one answer.

| Field | Rules |
| --- | --- |
| `question_id` | required, exists in `questions` |
| `selected_option_id` | nullable, exists in `question_options` |
| `written_answer` | nullable, string |

**Guards**

- `403` `{"message": "Unauthorized."}` if the caller is a student who does not own the attempt.
- `400` `{"message": "Cannot modify answers for a submitted exam."}` if `attempt.status !== 'in_progress'`.

**Write:** `Answer::updateOrCreate` on `(attempt_id, question_id)` — one row per question per attempt, so repeated saves are idempotent upserts.

**Response `200`** → `{"message": "Answer saved successfully", "answer": {...}}`

> The endpoint does **not** verify that `question_id` belongs to the attempt's exam, nor that `selected_option_id` belongs to that question. A mismatched pair is accepted and stored.

### `POST /attempts/{attempt}/submit`

Submit the attempt.

**Guards**

- `403` `{"message": "Unauthorized."}` if the student does not own the attempt.
- `400` `{"message": "Exam is already submitted."}` if `status !== 'in_progress'`.

**Side effect:** sets `submitted_at = now()`, then calls `EvaluationService::autoEvaluateAttempt()`:

- Every `mcq` / `true_false` answer is graded automatically and **not** overridable — correct ⇒ full `question.marks`, otherwise `0`. Unanswered MCQs get a zero-mark answer row created.
- Every `written` question with a non-null `marks_obtained` contributes its marks; any written question still without marks sets `hasPendingWritten`.
- The attempt's `status` becomes `submitted` if written questions are pending, else `evaluated`.
- If it becomes `evaluated`, `ResultService::generateResult()` creates the `Result` row (percentage, grade band, pass/fail). `published_at` is set **only if the exam is already `ended`**; otherwise the result is created invisible to the student.

**Response `200`** → `{"message": "Exam submitted successfully.", "attempt": {...}}` with `result`, `exam` and `answers` loaded.

> The backend does **not** enforce the exam duration. The timer is a client-side concern derived from `started_at`; a student who keeps the tab open past `started_at + duration_minutes` can still save and submit.

### `GET /api/student/results`

The student's **published** results only (`whereNotNull('published_at')`), newest first, each with `exam.course` and `attempt` loaded.

### `GET /api/student/my-routines`

The student's seat allocations for **published** routines only. Each row carries `routine.exam.course` and `roomAllocation.room`.

```json
[
  {
    "id": 1,
    "routine_id": 1,
    "room_allocation_id": 1,
    "student_id": 1,
    "seat_number": "1",
    "routine": { "id": 1, "title": "...", "exam_date": "2026-10-01", "start_time": "10:00:00", "end_time": "12:00:00", "status": "published", "exam": { "course": {...} } },
    "room_allocation": { "id": 1, "room": { "id": 1, "room_number": "401", "building": "Main", "capacity": 40 } }
  }
]
```

---

## 7. Shared detail endpoints (any role, ownership-checked)

### `GET /api/attempts/{attempt}`

**Guards** — if the caller is a student and `attempt.student_id !== <their student id>` → `403` `{"message": "Unauthorized."}`. Teachers and admins can read any attempt.

Loads `student.user`, `student.department`, `exam.course`, `exam.questions.options` (options projected to `id, question_id, option_text` **for students only** — staff get the full option records including `is_correct`), `answers`, `result`.

### `GET /api/results/{result}`

**Guards** — for students:

- `403` `{"message": "Unauthorized."}` if the result is not theirs.
- `400` `{"message": "Result is not published yet."}` if `published_at IS NULL`.

Teachers and admins bypass both checks.

Loads `student.user`, `student.department`, `exam.course.department`, `exam.creator`, `attempt.answers.question.options`, `attempt.answers.selectedOption`.

---

## 8. Quick endpoint index

| Method | URI | Roles |
| --- | --- | --- |
| POST | `/api/login` | public |
| POST | `/api/logout` | any |
| GET | `/api/me` | any |
| PUT | `/api/profile` | any |
| POST | `/api/change-password` | any |
| GET | `/api/attempts/{attempt}` | any (ownership-checked) |
| GET | `/api/results/{result}` | any (ownership-checked) |
| GET | `/api/admin/dashboard-stats` | admin |
| GET/POST | `/api/departments` | admin |
| GET/PUT/DELETE | `/api/departments/{department}` | admin |
| GET/POST | `/api/students` | admin |
| GET/PUT/DELETE | `/api/students/{student}` | admin |
| GET/POST | `/api/teachers` | admin |
| GET/PUT/DELETE | `/api/teachers/{teacher}` | admin |
| GET | `/api/courses` | teacher, admin |
| POST | `/api/courses` | admin |
| GET | `/api/courses/{course}` | teacher, admin |
| PUT/DELETE | `/api/courses/{course}` | admin |
| GET | `/api/rooms` | teacher, admin |
| POST | `/api/rooms` | admin |
| GET/PUT/DELETE | `/api/rooms/{examRoom}` | admin |
| GET | `/api/teacher/dashboard-stats` | teacher, admin |
| GET/POST | `/api/exams` | teacher, admin |
| GET/PUT/DELETE | `/api/exams/{exam}` | teacher, admin |
| POST | `/api/exams/{exam}/publish` | teacher, admin |
| POST | `/api/exams/{exam}/unpublish` | teacher, admin |
| GET/POST | `/api/exams/{exam}/questions` | teacher, admin |
| PUT/DELETE | `/api/questions/{question}` | teacher, admin |
| POST | `/api/attempts/{attempt}/evaluate` | teacher, admin |
| GET | `/api/exams/{exam}/results` | teacher, admin |
| POST | `/api/exams/{exam}/publish-results` | teacher, admin |
| POST | `/api/exams/{exam}/unpublish-results` | teacher, admin |
| GET/POST | `/api/routines` | teacher, admin |
| GET/PUT/DELETE | `/api/routines/{examRoutine}` | teacher, admin |
| POST | `/api/routines/{examRoutine}/publish` | teacher, admin |
| POST | `/api/routines/{examRoutine}/unpublish` | teacher, admin |
| POST | `/api/routines/{examRoutine}/auto-allocate` | teacher, admin |
| GET | `/api/routines/{examRoutine}/seat-chart` | teacher, admin |
| GET | `/api/student/dashboard-stats` | student |
| GET | `/api/student/available-exams` | student |
| POST | `/api/exams/{exam}/attempt` | student |
| POST | `/api/attempts/{attempt}/answer` | student |
| POST | `/api/attempts/{attempt}/submit` | student |
| GET | `/api/student/results` | student |
| GET | `/api/student/my-routines` | student |
