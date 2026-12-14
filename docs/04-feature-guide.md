# Feature Guide

Every feature of SUEMS, end to end: what it does, who uses it, which screens and API calls are involved, and how the pieces fit together.

**Contents**

1. [Authentication & session](#1-authentication--session)
2. [Administration](#2-administration)
3. [Teaching](#3-teaching)
4. [Exam authoring](#4-exam-authoring)
5. [Scheduling, rooms & seating](#5-scheduling-rooms--seating)
6. [Taking an exam](#6-taking-an-exam)
7. [Grading & evaluation](#7-grading--evaluation)
8. [Results, grades & publication](#8-results-grades--publication)
9. [Student dashboard & results](#9-student-dashboard--results)
10. [Seat assignment](#10-seat-assignment)
11. [Profile & security](#11-profile--security)
12. [Cross-cutting behaviours](#12-cross-cutting-behaviours)

---

## 1. Authentication & session

### 1.1 Signing in

**Screen:** `/signin` → `pages/AuthPages/SignIn.tsx` → `components/auth/SignInForm.tsx`

**Flow**

```
SignInForm.handleLogin
  → AuthContext.login({email, password})
      → authService.login()  →  POST /api/login
  → on success: store suems_token + suems_user, then route by role
```

The form validates that both fields are non-empty before calling the API. On failure it renders an `<Alert variant="error">` whose message is `err.response.data.message`, falling back to `err.response.data.errors.email[0]`, then to a generic "Invalid email or password."

**Post-login redirect** (in `SignInForm`):

| Role | Destination |
| --- | --- |
| `admin` | `/admin/dashboard` |
| `teacher` | `/teacher/dashboard` |
| anything else | `/student/dashboard` |

> **This redirect is duplicated.** `pages/HomeRedirect.tsx` implements the same mapping for the `/` route. If you change where users land after login, change **both**.

**Quick demo sign-in.** The sign-in page carries a "Quick Demo Sign In" panel with three one-click buttons that call the same `handleLogin` with seeded credentials:

| Button | Email | Password |
| --- | --- | --- |
| Admin | `admin@versity.edu` | `password123` |
| Teacher | `teacher@versity.edu` | `password123` |
| Student | `student@versity.edu` | `password123` |

### 1.2 Token storage and re-validation

Two `localStorage` keys are the entire session:

| Key | Contents |
| --- | --- |
| `suems_token` | the raw Sanctum bearer token |
| `suems_user` | `JSON.stringify(user)` — the full user object including `role` and the `student`/`teacher` profile |

Other keys in use: `theme` (ThemeContext), `i18nextLng` and `language` (LanguageContext + i18next bootstrap).

On mount, `AuthContext` runs a `useEffect` keyed on `token`: if a token exists it calls `GET /api/me`.

- **Success** → `setUser(res.user)` and re-write `suems_user`.
- **Failure** → `setUser(null)`, `setToken(null)`, and remove both localStorage keys.

Either way `isLoading` is cleared. Until `isLoading` is false, `ProtectedRoute` shows a full-screen spinner.

### 1.3 Attaching the token

`src/services/api.ts` defines one axios instance. Its **request interceptor** reads `localStorage.getItem('suems_token')` on every request and sets `Authorization: Bearer <token>`.

Base URL: `import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api'`.

### 1.4 The 401 handler — a hard redirect

The axios **response interceptor** watches for HTTP 401:

```ts
if (error.response && error.response.status === 401) {
  localStorage.removeItem('suems_token');
  localStorage.removeItem('suems_user');
  if (window.location.pathname !== '/signin') {
    window.location.href = '/signin';
  }
}
```

`window.location.href` performs a **full page navigation**, bypassing react-router entirely. React state (including `AuthContext`) is discarded and rebuilt from localStorage — which is now empty, so the app comes back logged out.

> Do not rely on router state after a 401. The interceptor does not reset `AuthContext` in memory; the reload does it.

### 1.5 Signing out

`UserDropdown`'s "Sign Out" item (and the sidebar footer button) call `AuthContext.logout()`:

1. `authService.logout()` → `POST /api/logout` — deletes the server-side token. Errors are swallowed.
2. `finally` → remove `suems_token` and `suems_user` from localStorage.
3. `AuthContext.logout`'s own `finally` → clear `user`/`token` state and reset `isLoading`.

### 1.6 Route guarding

`components/common/ProtectedRoute.tsx` wraps every app route.

| Condition | Behaviour |
| --- | --- |
| `isLoading` | Full-screen spinner ("Loading University Exam System…") |
| Not authenticated, or no user | `<Navigate to="/signin" state={{ from: location }} replace />` |
| Role not in `allowedRoles` | Redirect to that user's own dashboard (`admin`/`teacher`/`student`), else `/signin` |

> **Gap.** The role check is `role && !allowedRoles.includes(role)`. A user whose `role` is `null` therefore **passes** a role-restricted route in the UI. The backend still rejects the request with `403`, so the result is a broken screen rather than a data leak.
>
> `state.from` is preserved on redirect but `SignInForm` ignores it and always role-redirects after login.

---

## 2. Administration

**Screens:** `/admin/dashboard`, `/admin/departments`, `/admin/students`, `/admin/teachers`, `/admin/courses`, `/admin/rooms`

All admin pages are admin-only (`allowedRoles={['admin']}`) and all call `role:admin` endpoints.

### 2.1 Admin dashboard — `/admin/dashboard`

`dashboardService.getAdminStats()` → `GET /api/admin/dashboard-stats`

**Data**

- 5 metric cards: Students, Faculty, Departments, Courses, Total Exams.
- `department_stats` → an **ApexCharts grouped bar chart** ("Department Distribution") with two series, Students and Courses, per department.
- `recent_exams` → a "Recently Scheduled Examinations" table (title, course, duration, total marks, status badge, scheduled date).

Each metric card links into the corresponding management list. Errors render `<LoadError />`.

> **Bundling note.** This page imports `react-apexcharts` at module level. `components/exam/PerformanceChart.tsx` lazy-loads it instead. Follow the pattern of the file you are editing.

### 2.2 Departments — `/admin/departments`

`departmentService` → `GET/POST/PUT/DELETE /api/departments`

- **List**: table of Code, Department Name, Students, Faculty, Courses, Actions. The three counts come from `withCount` on the backend.
- **Search**: client-side filter on name / code.
- **Pagination**: `usePagination` above the table.
- **Create / edit**: a shared `Modal` with code (auto-uppercased), name, description. Field-level errors are mapped from `validationErrors(error)` onto the `Input` `error` / `hint` props.
- **Delete**: `confirm(...)` from `useFeedback`, then `notify(apiError(err, …))` on failure.

### 2.3 Faculty / Teachers — `/admin/teachers`

`teacherService` → `GET/POST/PUT/DELETE /api/teachers`; `departmentService.getAll()` for the filter and the form's department select.

- **List**: Employee ID + department code, Name + email, Designation, Assigned Courses as code chips, Edit / Delete.
- **Filters**: free-text search (name / email / employee_id) and a department `Select`.
- **Create**: name, email, department, employee_id, designation, optional password. The payload **omits `password` when blank**, so the backend applies its `teacher123` default. The password label differs between create and edit.
- A `requestId` ref discards stale list responses.

> **Known defect.** `usePagination(teachers, search + selectedDeptId)` paginates the **unfiltered** array while the table body renders `pagination.items`; the text filter is applied to a separate `filteredTeachers` array that is only consulted for the "no results" empty state. The visible rows can therefore disagree with the search box. (`StudentList` does not have this problem because its search is server-side.)

### 2.4 Students — `/admin/students`

`studentService.getAll({department_id, search})` → `GET /api/students`; `departmentService.getAll()`.

- **List**: Student ID, Full Name + email, Department code, Batch & Semester, Actions.
- **Filters**: free-text search and a department `Select`. The search is **server-side** (`?search=`) with a 300 ms debounce, matching `StudentController::index`'s `search` rule (matches `students.student_id` or the user's `name` / `email`).
- **Enrol**: Student ID, Department, Full Name, University Email, Batch, Semester, Password (optional; the backend default is `student123`).

### 2.5 Courses — `/admin/courses`

`courseService` → `/api/courses`; `departmentService.getAll()`; `teacherService.getAll()` for the instructor select.

- **List**: Code, Title, Department, Credit & Semester, Assigned Instructor (or "Unassigned"), Actions.
- **Modal**: code (uppercased), department, title, credit hours (step 0.5), semester, instructor.

### 2.6 Exam rooms — `/admin/rooms`

`roomService` → `GET/POST/PUT/DELETE /api/rooms`.

- A 4-stat bar: Total Rooms, Total Capacity, Avg Capacity, Buildings.
- A table of rooms with create / edit / delete.
- Room fields: number, building, capacity (1–500), description.

> **Styling outlier.** This page does **not** use the shared `PageMeta` / `PageBreadCrumb` / `Modal` / `useFeedback` / `Pagination` primitives. It renders its own `min-h-screen … p-6` shell *inside* `AppLayout` (double padding), a hand-rolled modal, and uses native `window.confirm` / `window.alert`. Element ids are present for tests: `create-room-btn`, `edit-room-{id}`, `delete-room-{id}`, `room-number-input`, `room-building-input`, `room-capacity-input`, `room-description-input`, `save-room-btn`.
>
> The same outlier pattern applies to `RoutineListPage`, `RoutineCreatePage`, `RoutineDetailPage`, and `MySeatPage`.

### 2.7 Admin deletion semantics

Deleting a student or teacher removes **both** the profile row and the `users` login row. Deleting a **department** cascades to its `students` and `teachers` profile rows — but leaves the underlying `users` accounts alive, orphaned and unable to log in usefully.

---

## 3. Teaching

**Screens:** `/teacher/dashboard`, `/teacher/exams`, `/teacher/exams/create`, `/teacher/exams/:id/questions`, `/teacher/exams/:id/evaluate`, `/teacher/results`, `/teacher/exams/:id/results`, `/teacher/routines`, `/teacher/routines/create`, `/teacher/routines/:id`

All teacher routes also admit `admin`.

### 3.1 Teacher dashboard — `/teacher/dashboard`

`dashboardService.getTeacherStats()` → `GET /api/teacher/dashboard-stats`

**Data (scoped to exams the caller created)**

- 4 metric cards: My Exams, Active/Published Exams, Students Participated, Avg Class Performance (+ Highest).
- A **pending-evaluations warning banner** appears when `pending_evaluations > 0`, with a "Review Now →" link to `/teacher/exams`.
- A "Recent Examinations" table (title, course, questions count, attempts count, status badge) with per-row links to the question bank and the evaluation page.
- A "+ Create New Exam" button.

### 3.2 Exam list — `/teacher/exams`

`examService.getAll({ my_exams: 1 })` → `GET /api/exams`; `publish` / `unpublish` / `delete`.

- Search by title or course code (client-side), `Pagination`, and a "Schedule New Exam" button.
- The table shows Title + course, Type + schedule, Marks & Time, Questions count, `StatusBadge`, and Actions.
- The Actions cell keeps one primary action visible ("Questions" link) and groups the rest in a `<details>` "More actions" disclosure: Publish (when draft) / Unpublish (when published), "Submissions (n)" → evaluation page, "Results" → grade sheet, and Delete (behind a confirm modal).
- A single `busy` id guards concurrent mutations.

---

## 4. Exam authoring

### 4.1 The three-step wizard — `/teacher/exams/create`

`pages/Teacher/ExamCreate.tsx`

**Services:** `courseService.getAll()` → `GET /api/courses`; `examService.create()` → `POST /api/exams`; `questionService.create()` → `POST /api/exams/{id}/questions` (one call per question, sequentially); `examService.publish()` → `POST /api/exams/{id}/publish`.

**Step 1 — Exam Details**

Course select (defaults to the first course), title, type (`midterm | final | quiz | class_test`), `datetime-local` schedule, duration (5–300 minutes), total marks, pass marks.

**Step 2 — Question Bank**

Add buttons: `+ MCQ` (4 options, 5 marks, medium), `+ True/False` (auto True/False options, 2 marks, easy), `+ Written` (no options, 10 marks, hard). Per question: text, marks, difficulty, and a radio to mark the single correct option. A question can be removed while more than one remains.

**Step 3 — Review & Schedule**

Summary tiles (title, duration, total marks, question count) plus two commit buttons: **"Save as Draft"** and **"Save & Publish Immediately"**.

**Validation gates**

- `validDetails()` — title and course present; total marks a positive integer; `1 ≤ pass_marks ≤ total_marks`; duration an integer 1–300; schedule parseable.
- `validQuestions()` — at least one question; **the sum of question marks must equal `total_marks`**; every question has text and positive marks; non-written questions have ≥ 2 non-empty options with exactly one correct.

**Draft resilience.** Both steps are persisted with `useSessionDraft` under:

| Key | Contents |
| --- | --- |
| `suems-exam-draft-{user.id}-info` | step 1 state |
| `suems-exam-draft-{user.id}-questions` | step 2 state |
| `suems-exam-draft-{user.id}-created` | the created exam id |

If the exam was created but a later step fails, the page navigates to `/teacher/exams/{id}/questions` with `state: { partial: true }` (which surfaces `upgrade.draftPartial`) instead of creating a duplicate. On success the drafts are removed and the page navigates to the question bank.

### 4.2 Question bank — `/teacher/exams/:id/questions`

`examService.getById()` → `GET /api/exams/{id}`; `questionService.getByExam()` → `GET /api/exams/{id}/questions`; create / update / delete.

- An exam header card (course code, exam type, title), "Back to Exams", "+ Add Question".
- Question cards show `Q{n}`, type, difficulty badge, marks, and Edit / Delete.
- Options render in a grid with the correct one highlighted and tagged "✓ Correct Answer".
- The modal's type select **resets the options to True/False** when switched to `true_false`.
- Validation: text non-empty, marks > 0, and for choice questions all options filled with exactly one correct.

> **Note on update semantics.** `PUT /api/questions/{question}` **deletes and recreates every option** whenever `options` is supplied. Option ids are therefore not stable across an update.

---

## 5. Scheduling, rooms & seating

### 5.1 Routine list — `/teacher/routines`

`routineService.getAll()` → `GET /api/routines`; publish / unpublish / delete.

A card list (not a table). Each card shows a Draft/Published pill, exam type pill, title, course code/name, formatted date, start–end time, venue, room-allocation chips ("Room 401 (30 seats)") and an "N students allocated" chip. Actions: "View Seat Chart", Publish/Unpublish, Delete.

> Teachers only see routines they created — the backend filters on `created_by` for the `teacher` role.

### 5.2 Routine creation — `/teacher/routines/create`

`services`: **`api.get('/exams')` directly via the raw axios instance** (this page is the one place that bypasses the service layer); `roomService.getAll()` → `GET /api/rooms`; `routineService.create()` → `POST /api/routines`.

**Payload**

```ts
{
  exam_id: number,
  title: string,
  exam_date: string,       // YYYY-MM-DD
  start_time: string,      // H:i
  end_time: string,        // H:i
  venue_building?: string,
  instructions?: string,
  rooms: { room_id: number, capacity_used: number }[]
}
```

**UI**: a "Routine Details" card (exam select, title, date + start/end time, venue, instructions) and a "Room Allocation" card with dynamic rows (room select + "students to seat", defaulting to the room's capacity), a live total-capacity readout, and add/remove buttons. A warning banner appears when no rooms exist.

**Client-side validation**: all required fields present, at least one room entry, every entry has a room, and **no duplicate `room_id`s** (this matters — the DB has a unique constraint on `(routine_id, room_id)` and a duplicate would cause a 500).

**Backend side effects on create**

1. The routine row is created (`status = 'draft'`, `created_by = <caller>`).
2. One `exam_room_allocations` row per entry, with `sort_order` = array index.
3. `RoutineAllocationService::allocate()` runs immediately.

### 5.3 The allocation algorithm

`app/Services/RoutineAllocationService.php`

```
1. Load the routine with its room allocations and the exam's course.
2. Students = all students in the course's department, ordered by student_id ASC.
3. Delete every existing seat allocation for this routine.
4. Walk room allocations in sort_order; for each, fill seats 1..capacity_used
   from the student queue; seat_number is the string "1", "2", "3", …
5. Stop early if the student queue runs out.
```

Returns `{ allocated, total_students, message }`. Students **not** in the exam's course department are never seated, and students beyond the total capacity are left unallocated.

### 5.4 Seat chart — `/teacher/routines/:id`

`routineService.getSeatChart()` → `GET /api/routines/{id}/seat-chart`; `autoAllocate()`; `publish()` / `unpublish()`.

- A header card with the Draft/Published pill, course/department, schedule tiles (Date, Time, Venue, Students Allocated `totalAllocated / totalCapacity`), and an instructions banner.
- A **room-wise seat chart**: each room is an expandable accordion (all expanded by default) with a capacity fill bar — green below 60 %, amber 60–89 %, red at 90 % and above — and a student table (Seat, Student ID, Name, Batch, Semester).
- Actions: "⟳ Re-Allocate" (a native `confirm` warning that it overrides existing assignments), Publish/Unpublish, and "🖨 Print" (`window.print()`; print styles hide the action buttons).

Element ids: `auto-allocate-btn`, `publish-routine-detail-btn`, `print-seat-chart-btn`, `toggle-room-{id}`.

---

## 6. Taking an exam

**Screen:** `/student/exams` → `/student/exams/:id/attempt` → `pages/Student/ExamAttemptPage.tsx`

This is the most complex page in the app. It runs a **three-phase state machine**.

### 6.1 Phase 1 — Readiness

Visiting `/student/exams/:id/attempt` **does not start the timer**. The page loads `GET /api/student/available-exams` and renders `components/exam/ExamReadiness.tsx` with the matching exam:

- It ticks `now` every second and computes `available` = *resuming* **or** (`status` is `published`/`ongoing` **and** `scheduled_at <= now`).
- It shows a details list: duration, marks, pass marks, scheduled time — plus rules/help text.
- The **Begin** / **Resume** button is disabled while busy or when not available.

Pressing Begin calls `POST /api/exams/{id}/attempt`, which creates the attempt or resumes an existing in-progress one. The response supplies the exam with its questions **and the already-saved answers**.

For a resumed attempt the page also **recovers unsaved answers** from `sessionStorage['suems-unsaved-answers-{attemptId}']` and re-enqueues them.

### 6.2 Phase 2 — Active exam

- A sticky header bar: course code, question count, `ExamTimer`, Submit button.
- One question at a time in a `QuestionCard` inside a `<fieldset disabled>` — so Previous / Next navigation cannot race with input events.
- `QuestionNavigator` in the right column: a 5-column palette of numbered buttons (answered = solid success, current = brand ring), a "N / M Answered" header, and a legend. Clicking a number jumps to that question.
- An "Exam Instructions" card.
- The last question's button reads "Complete & Submit ✓".

**Question rendering** (`components/exam/QuestionCard.tsx`): header with `Q{n}`, a type label (Multiple Choice / True / False / Written / Descriptive), a difficulty badge (easy → success, medium → warning, hard → error), and the marks. `mcq` and `true_false` render `MCQOption` buttons (letter badge A–F, text, radio dot); `written` renders a 7-row `<textarea>` labelled "Your Written Response:".

### 6.3 The timer

`remainingSeconds = max(0, duration_minutes × 60 − (now − started_at))`

The remaining time is derived from the **server's `started_at`**, not from a local countdown, so a resumed attempt keeps counting while the student was away.

`components/exam/ExamTimer.tsx` formats to `HH:MM:SS`, applies error styling under 60 seconds, and fires `onTimeUp` **exactly once** (guarded by a ref).

**Time-up is not an auto-submit.** It opens a non-dismissable `TimeUpModal` ("Your examination time has ended") with a single submit button; the student must explicitly submit.

> **The timer is client-side only.** The backend does not enforce the duration — a student who keeps the tab open past the limit can still save and submit.

### 6.4 Answer persistence — `src/utils/answerSaveQueue.ts`

The core reliability mechanism. `AnswerSaveQueue` takes a `save(questionId, answer)` writer function and exposes:

| Member | Behaviour |
| --- | --- |
| `enqueue(id, answer)` | Bumps a monotonic `revision` for that question, stores it in a `dirty` map, and appends to a promise `tail`. When the task runs it **skips** if the dirty revision for that id has moved on — so a slow older response can never overwrite a newer answer. Otherwise it awaits `save()` and clears the dirty entry if it is still current. Errors are swallowed and the dirty entry is **kept** for explicit retry. |
| `get status()` | `'saving'` if any write is pending, else `'error'` if anything is dirty, else `'saved'`. |
| `snapshot()` | A copy of the dirty entries. |
| `flush()` | Awaits the tail, re-enqueues every dirty entry, awaits again, and **throws `new Error('Unsaved answers')`** if anything is still dirty. |
| `subscribe(listener)` | Status-change subscription; returns an unsubscribe function. |

**In the UI**

- A top banner shows `upgrade.saving` / `upgrade.saved` / `upgrade.saveError`.
- A "Retry saving" button calls `queue.flush()`.
- A `beforeunload` listener warns when `queue.status !== 'saved'`.
- Unsaved answers are mirrored into `sessionStorage['suems-unsaved-answers-{attemptId}']` and removed once saved.
- `answeredQuestionIds` is derived from the answers map — an option selected **or** a non-blank written answer.

### 6.5 Submission

```
requestSubmit()
  → confirm(t('upgrade.submitConfirm', {done, total}))      // accessible Modal
  → handleSubmitExam()
      → await queue.flush()        // may throw "Unsaved answers"
      → attemptService.submitAttempt(attemptId)  → POST /api/attempts/{id}/submit
```

If `flush()` throws, the error is shown and **the exam is not submitted**. A `submitting` ref prevents a double submit. The same `handleSubmitExam` runs from the `TimeUpModal` button.

### 6.6 Phase 3 — Submitted

A success card. If the attempt already reached `evaluated` the page shows the score and a `GradeBadge`; otherwise it explains that MCQs were auto-graded and written answers await faculty grading. Buttons link to `/student/results` and `/student/exams`.

### 6.7 What the backend does on submit

`POST /api/attempts/{id}/submit` → `EvaluationService::autoEvaluateAttempt()`

- Every `mcq` / `true_false` answer is graded **automatically and irreversibly**: correct ⇒ full `question.marks`, otherwise `0`. Unanswered MCQs get a zero-mark answer row created.
- Every `written` question with a non-null `marks_obtained` contributes its marks; any written question still without marks sets `hasPendingWritten`.
- The attempt's status becomes `submitted` if written questions are pending, else `evaluated`.
- If it becomes `evaluated`, `ResultService::generateResult()` writes the `results` row. `published_at` is set **only if the exam is already `ended`** — otherwise the result exists but is invisible to the student.

---

## 7. Grading & evaluation

**Screen:** `/teacher/exams/:id/evaluate` → `pages/Teacher/EvaluationPage.tsx`

**Services:** `examService.getById()` → `GET /api/exams/{id}` (supplies `attempts[]`); `attemptService.getAttempt()` → `GET /api/attempts/{id}`; `attemptService.evaluateWritten()` → `POST /api/attempts/{id}/evaluate`; `resultService.publishExamResults()` → `POST /api/exams/{id}/publish-results`.

### 7.1 Layout

Three columns. The left is a scrollable list of student submissions (name, status badge — Evaluated / Needs Review / In Progress — student id, score). The right is the grading panel for the selected attempt.

### 7.2 Grading panel

- A student banner with the total score and a `GradeBadge`.
- Per-answer cards:
  - **Objective answers** (MCQ / True-False) are **read-only** — they show the student's selection and a Correct/Incorrect auto-score badge. Teachers cannot override an auto-graded mark.
  - **Written answers** show the student's text plus an **Awarded Marks** number input (step 0.5, max = the question's marks) and an **Instructor Feedback** input.
- A "Save Written Evaluations & Calculate Grade" button appears only when the attempt has written questions.

**Client-side validation**: every written answer must be scored between 0 and the question's maximum marks (`upgrade.gradeValidation`).

### 7.3 Interaction details

- A `dirty` flag triggers `confirm(t('upgrade.discardGrades'))` when switching attempts with unsaved grades.
- A `requestVersion` ref discards stale attempt responses.
- A "Next submission needing review" button jumps to the next attempt whose status is `submitted`.
- "📢 Publish Final Results" opens `confirm(t('upgrade.publishPrompt', {title, count}))` — naming the exam and the affected student count — before publishing.

### 7.4 What the backend does on evaluate

`EvaluationService::gradeWrittenQuestions()`

1. Only `written` questions are graded. `mcq` / `true_false` entries in the payload are **silently ignored**.
2. `marks_obtained` is clamped to the question's `marks`.
3. `is_correct` is derived as `marks_obtained >= (question.marks / 2)` — **half marks counts as correct**.
4. `teacher_feedback` is stored on the answer.
5. `attempt.total_marks_obtained` is recomputed as the sum of all answer marks.
6. If every written question now has a non-null `marks_obtained`, the attempt becomes `evaluated` and a `Result` row is generated. Otherwise it stays `submitted`.

---

## 8. Results, grades & publication

### 8.1 Grade sheet — `/teacher/exams/:id/results`

`examService.getById()` and `resultService.getExamResults()` in a `Promise.all`; plus publish / unpublish.

- An exam header (course, type, title, total/pass marks) with an "📝 Evaluation Studio" link back to the evaluation page.
- A **publication status card** that flips between "Results are Publicly Published" (success) and "Results are Unpublished / Hidden" (warning) based on whether any result has a `published_at`.
- 4 analytic cards: Total Examinees, Passing Rate %, Class Average, Highest Score.
- A ranked **"Class Grade Sheet & Rankings"** table: Rank #, Student name + id + department, Marks Obtained / total, Percentage, Letter Grade (`GradeBadge`), GPA (`grade_point.toFixed(2)`), Status, and a Published/Hidden flag.

Publish and unpublish both go through `confirm(...)`; success/error appear as inline banners.

### 8.2 The publication model

| Action | Effect |
| --- | --- |
| `POST /api/exams/{id}/publish-results` | Sets `published_at = now()` on **every** result of the exam, **and flips the exam's status to `ended`**. |
| `POST /api/exams/{id}/unpublish-results` | Sets `published_at = null` on every result. Does **not** restore the exam's status. |

`published_at IS NULL` is the single gate on student visibility: `ResultController::studentResults` filters on it, `ResultController::show` returns HTTP 400 for students when it is null, and `DashboardController::studentStats` counts only published results.

### 8.3 Grade calculation

`ResultService::generateResult()`

```
percentage  = (obtained_marks / exam.total_marks) * 100,  rounded to 2 dp
grade       = the `grades` row where min_percentage <= percentage <= max_percentage
              (fallback: 'F' with grade_point 0.00 if no row matches)
grade_point = that row's grade_point
status      = 'pass' if obtained_marks >= exam.pass_marks else 'fail'
```

The result row is an `updateOrCreate` keyed on `attempt_id`, so re-grading overwrites in place. Note that re-grading **resets `published_at` to null** unless the exam is already `ended`.

### 8.4 All-results hub — `/teacher/results`

`examService.getAll()` → `GET /api/exams` (no filters).

A table of exams (title + type/duration, course + department, total marks, examinees = `attempts_count`, status badge) with per-row "📊 Results & Grade Sheet" and "Evaluate" links. No pagination, no filters.

This page is also on the **admin** sidebar, so administrators can reach every exam's results.

---

## 9. Student dashboard & results

### 9.1 Dashboard — `/student/dashboard`

`dashboardService.getStudentStats()` → `GET /api/student/dashboard-stats`

- 4 metric cards: Upcoming Exams, Completed Exams, Average Exam GPA (2 dp, "Out of 4.00"), Exams Passed (`passed / completed`).
- A `PerformanceChart` (ApexCharts bar) fed by `stats.subject_performance`.
- A "Latest Results" list (course code, title, score, `GradeBadge`) plus a "Check Available Examinations" CTA.
- An "Upcoming & Active Examinations" table with a "Take Exam →" link per row.
- A help banner (`upgrade.gpaHelp`) clarifying that the GPA is the average grade point of **published** results, not a credit-weighted transcript GPA.

### 9.2 Available exams — `/student/exams`

`examService.getAvailableForStudent()` → `GET /api/student/available-exams` (called on mount and again by the retry button).

- A `type="search"` field filtering client-side across title, course code, and course name, with a Clear button and a result count.
- A responsive card grid of `ExamCard`s with `role="student"`.
- Distinct empty states for "no exams at all" vs. "no matches for your search".

`ExamCard` shows the course code, title, status badge, a duration/total-marks/pass-marks grid, the formatted `scheduled_at`, and a role-dependent footer:

| Student state | Footer |
| --- | --- |
| Attempt submitted or evaluated | "Completed" + link to `/student/results` |
| Exam ended, no attempt in progress | "not available" text |
| Attempt in progress | Link to `/student/exams/{id}/attempt` labelled **Resume** |
| Otherwise | Link to `/student/exams/{id}/attempt` labelled **Review** |

### 9.3 Results list — `/student/results`

`resultService.getStudentResults()` and `examService.getAvailableForStudent()` in a `Promise.all`.

- Published results render as a grid of `ResultCard`s (1/2/3 columns): course code, exam title, `GradeBadge`, score `obtained / total`, percentage, GPA, "Published: <date>", and a "Detailed Breakdown →" link.
- A derived **`pending`** list — available exams whose attempt is not `in_progress` but which have no result yet — is rendered as "Completed exams awaiting results", tagged **"Awaiting grading"** when the attempt status is `submitted` and **"Awaiting publication"** when it is `evaluated`.
- Empty state: "No published examination results yet." with a link back to `/student/exams`.
- A help banner (`upgrade.resultHelp`) states that only published results appear.

### 9.4 Result detail — `/student/results/:id`

`resultService.getResultById()` → `GET /api/results/{id}`.

- A banner with course code/title, "Published on" date, final score `obtained / total`, percentage, `GradeBadge`, and GPA.
- Per-answer cards: `Q{n}`, type label, "Obtained: X / Y Marks", and a Correct/Incorrect badge. MCQ answers list every option with colour coding — the correct option in success styling tagged "Correct Answer", the student's wrong pick in error styling tagged "Your Selection". Written answers show the submitted text and, when present, an "Instructor Feedback" panel.
- A help banner (`upgrade.percentageHelp`) explaining `obtained ÷ total × 100`.

> **Minor defect.** The `loading` branch contains the `loadError` check *inside* it, so a failed load renders "Result not found or not published yet." rather than the standard `<LoadError />` component.

---

## 10. Seat assignment

**Screen:** `/student/my-seat` → `pages/Student/MySeatPage.tsx`

`routineService.getMyRoutines()` → `GET /api/student/my-routines`.

The endpoint returns the student's `student_seat_allocations` for **published routines only**, each carrying `routine.exam.course` and `roomAllocation.room`.

- One card per routine with an Upcoming/Past badge (`exam_date >= now`), a violet exam-type pill, title + course, and a prominent **"Report to → Room {room_number}"** hero block — brand gradient when upcoming, muted when past — with the building and the seat number.
- Date and time tiles, plus the routine instructions in an amber note.
- Empty state: "No seat assignments yet — Your teacher hasn't published an exam routine yet."

> Same styling outlier as the rooms and routines pages: its own `min-h-screen` shell, no `PageMeta` / `PageBreadCrumb`.

---

## 11. Profile & security

**Screen:** `/profile` → `pages/UserProfiles.tsx` — available to **any** authenticated role (no `allowedRoles`).

**Services:** `authService.updateProfile({name, email})` → `PUT /api/profile` (followed by `refreshUser()` → `GET /api/me`); `authService.changePassword({current_password, password, password_confirmation})` → `POST /api/change-password`.

- An identity header: initials avatar, name, role badge, "Active Account".
- **Role-specific credential cards**: student (Student ID/Roll, batch, department, semester), teacher (Faculty Employee ID, designation, department), admin (Authorization Level "Super Administrator", Management Scope, Security Protocol).
- Two forms: Personal Information (name, email) and Change Password (current, new, confirm) with client-side confirmation-match and minimum-length-6 checks.

> Changing the password does **not** revoke existing tokens.

---

## 12. Cross-cutting behaviours

### 12.1 Feedback and confirmations

The codebase deliberately avoids `window.alert` / `window.confirm` in the shared pages. `src/hooks/useFeedback.tsx` provides:

| API | Behaviour |
| --- | --- |
| `notify(text, 'error' \| 'success')` | Renders a dismissible inline banner. |
| `confirm(text)` | Returns a `Promise<boolean>` resolved by an accessible `Modal`. |
| `feedback` | The JSX to render in the page. |
| `message`, `clearFeedback()` | Direct access to the current message. |

Error text is normalised by `src/utils/apiError.ts`:

- `apiError(error, fallback)` — flattens a Laravel validation `errors` record into newline-joined text, then falls back to `response.data.message`, then to the supplied fallback.
- `validationErrors(error)` — returns a `Record<field, string>` for field-level display (each field's messages joined with a space).

> The four outlier pages (`RoomsManagementPage`, `RoutineListPage`, `RoutineCreatePage`, `RoutineDetailPage`, `MySeatPage`) still use native `window.confirm` / `window.alert`.

### 12.2 Load failures

`src/components/common/LoadError.tsx` is the standard failure component: a `role="alert"` card with `t('upgrade.loadError')` / `t('upgrade.loadHelp')` and a Retry button that calls an optional `onRetry` or falls back to `window.location.reload()`. It is used across roughly 14 pages.

### 12.3 Pagination

`src/hooks/usePagination.ts` implements **client-side** pagination over an in-memory array:

```ts
usePagination<T>(items, filter, size = 10)
// → { page, pages, total, items /* sliced */, setPage }
```

It resets to page 1 whenever the `filter` string changes. The backend returns full collections and has no pagination at all.

### 12.4 Drafts in session storage

`src/hooks/useSessionDraft.ts` persists a JSON value under a `sessionStorage` key and reports whether the write succeeded. It is used only by `pages/Teacher/ExamCreate.tsx` (keys `suems-exam-draft-{userId}-info` / `-questions` / `-created`).

### 12.5 Internationalisation

`src/i18n/index.ts` registers **only English** (`resources = { en: { common: enCommon } }`), with `defaultNS: "common"`, `fallbackLng: "en"`, `ns: ["common"]`.

> **Interpolation is single-brace.** `prefix: "{"`, `suffix: "}"` — so `t("upgrade.progress", { done, total })` renders `{done}`, not `{{done}}`.

`src/i18n/languages.ts` exposes only English in its `languages[]` array (Arabic / Spanish / German are commented out), so **only English is selectable in the UI**, even though `LanguageContext.AVAILABLE_LANGUAGES` still advertises all four.

`src/locales/{en,ar,es,de}/common.json` all exist, but `ar`, `es` and `de` contain only the `ux` and `upgrade` namespaces and are **never loaded**. `en/common.json` has 17 top-level namespaces; the 15 outside `ux` and `upgrade` are unused TailAdmin template dictionaries.

| Namespace | Keys | Purpose |
| --- | --- | --- |
| `upgrade.*` | 75 | Application copy — exam readiness, save status, grading, publishing, drafts, results |
| `ux.*` | 22 | Navigation, a11y, empty states, student-facing chrome |

Sidebar labels are **hard-coded English**, not `t()`.

### 12.6 Styling conventions

- Tailwind v4 configured **only** through `src/index.css` (`@theme` + `@utility`). Never create a `tailwind.config.*`.
- Dark mode is class-based (`.dark` on `<html>`), so every styled element needs a `dark:` variant.
- Use **CSS logical properties** — `ms-*`, `ps-*`, `start-*`, `border-s-*`, `text-start` — because Arabic RTL is a supported direction.
- Icons come only from the `@/icons` barrel (SVGR). Never inline raw SVG.
- `<PageMeta>` is the first child of every page; admin pages also render `<PageBreadCrumb>`.
- Prefer primitives from `src/components/ui` and `src/components/form` over raw HTML.
- Global state via `useSidebar()` / `useTheme()` / `useLanguage()` — don't add new providers.

### 12.7 Client-side pagination vs. server-side filtering

Filtering happens in two places depending on the page:

| Page | Filter location |
| --- | --- |
| Students | **Server-side** (`?search=`, `?department_id=`) with a 300 ms debounce |
| Teachers | Client-side search (with the pagination mismatch noted in §2.3) |
| Departments, Courses | Client-side search |
| Available exams | Client-side search across title / course code / course name |
