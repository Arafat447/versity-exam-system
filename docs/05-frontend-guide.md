# Frontend Guide

Architecture and conventions of the React SPA in `frontend/`. For feature behaviour see [`04-feature-guide.md`](04-feature-guide.md).

---

## 1. Entry point and providers

`src/main.tsx`

CSS side-effect imports come first: `flatpickr/dist/flatpickr.css`, `jsvectormap/dist/jsvectormap.css`, `simplebar-react/dist/simplebar.min.css`, `swiper/swiper-bundle.css`, `./index.css` — then `import "./i18n"` bootstraps i18next exactly once.

Provider nesting, outermost → innermost:

```
StrictMode
└── AuthProvider          (AuthContext)
    └── ThemeProvider     (ThemeContext)
        └── LanguageProvider (LanguageContext)
            └── AppWrapper (HelmetProvider from react-helmet-async)
                └── App
```

> `SidebarProvider` is **not** global — it is mounted inside `AppLayout`, so sidebar state resets on any route outside the layout.

---

## 2. Contexts

### 2.1 `AuthContext` — `src/context/AuthContext.tsx`

Exports `AuthProvider` and `useAuth()`.

| Member | Type / behaviour |
| --- | --- |
| `user` | `User \| null` |
| `token` | `string \| null` |
| `role` | `UserRole \| null` — derived as `(user?.role?.name as UserRole) \|\| null` |
| `isAuthenticated` | `!!token && !!user` |
| `isLoading` | `boolean` |
| `login(credentials)` | `Promise<LoginResponse>` — sets state, writes both localStorage keys |
| `logout()` | `Promise<void>` — requests logout (errors swallowed), then clears state and keys |
| `setUser` | Raw setter |
| `refreshUser()` | `Promise<void>` — `GET /me` and re-writes `suems_user` |

Initial state is hydrated from `localStorage`: `suems_user` (JSON-parsed) and `suems_token`.

A `useEffect` keyed on `[token]` re-validates via `authService.getMe()`; on failure it clears user, token, and both localStorage keys.

### 2.2 `ThemeContext`

`{ theme: "light" | "dark", toggleTheme() }`. Default `"light"`; on mount it reads `localStorage["theme"]`. An effect toggles the `dark` class and `data-color-scheme` on `document.documentElement` and persists the choice.

### 2.3 `SidebarContext`

`{ isExpanded, isMobileOpen, isHovered, activeItem, openSubmenu, toggleSidebar(), toggleMobileSidebar(), setIsHovered(), setActiveItem(), toggleSubmenu(item), setIsMobileOpen(open) }`.

Mobile is detected at `window.innerWidth < 1280` (the `xl` breakpoint). `isExpanded` reports `false` while mobile.

### 2.4 `LanguageContext`

Exports `LanguageProvider`, `useLanguage()`, `AVAILABLE_LANGUAGES`, and the types `LanguageCode` (`"en" | "ar" | "es" | "de"`) and `Language`.

`AVAILABLE_LANGUAGES` lists English (ltr), العربية (rtl), Español (ltr), Deutsch (ltr). An effect syncs `document.documentElement.lang` and `.dir` and writes `localStorage["i18nextLng"]` and `localStorage["language"]`. It listens to i18next's `languageChanged` event.

> Only English actually works — see §9.

---

## 3. Routing

All routing lives in `src/App.tsx`. Every page is `React.lazy`-loaded and rendered under a single `<Suspense fallback={t("upgrade.loading")}>` inside a `<BrowserRouter>`, with `<ScrollToTop />` mounted alongside.

| Path | Element | Guard |
| --- | --- | --- |
| `/` | `HomeRedirect` | none (renders inside `AppLayout`; redirects itself) |
| `/admin/dashboard` | `AdminDashboard` | `['admin']` |
| `/admin/departments` | `DepartmentList` | `['admin']` |
| `/admin/students` | `StudentList` | `['admin']` |
| `/admin/teachers` | `TeacherList` | `['admin']` |
| `/admin/courses` | `CourseList` | `['admin']` |
| `/admin/rooms` | `RoomsManagementPage` | `['admin']` |
| `/teacher/dashboard` | `TeacherDashboard` | `['teacher','admin']` |
| `/teacher/exams` | `ExamList` | `['teacher','admin']` |
| `/teacher/exams/create` | `ExamCreate` | `['teacher','admin']` |
| `/teacher/exams/:id/questions` | `QuestionBank` | `['teacher','admin']` |
| `/teacher/exams/:id/evaluate` | `EvaluationPage` | `['teacher','admin']` |
| `/teacher/results` | `AllResultsPage` | `['teacher','admin']` |
| `/teacher/exams/:id/results` | `ExamResultsPage` | `['teacher','admin']` |
| `/teacher/routines` | `RoutineListPage` | `['teacher','admin']` |
| `/teacher/routines/create` | `RoutineCreatePage` | `['teacher','admin']` |
| `/teacher/routines/:id` | `RoutineDetailPage` | `['teacher','admin']` |
| `/student/dashboard` | `StudentDashboard` | `['student']` |
| `/student/exams` | `AvailableExams` | `['student']` |
| `/student/exams/:id/attempt` | `ExamAttemptPage` | `['student']` |
| `/student/results` | `MyResults` | `['student']` |
| `/student/results/:id` | `ResultDetailPage` | `['student']` |
| `/student/my-seat` | `MySeatPage` | `['student']` |
| `/profile` | `UserProfiles` | any authenticated user |
| `/signin` | `SignIn` | standalone — no layout, no guard |
| `/signup` | `SignUp` | standalone — no layout, no guard |
| `*` | `NotFound` | 404 fallback |

`HomeRedirect` shows a spinner while loading, navigates to `/signin` when unauthenticated, and otherwise to the role's dashboard.

---

## 4. Service layer

`src/services/api.ts` exports the shared axios instance (default export). Everything else is a domain module exporting a plain object of `async` methods typed `Promise<T>` that call the instance and `return response.data`.

There is **no envelope abstraction** and **no Laravel pagination handling**. A couple of methods unwrap ad hoc — `attemptService.submitAttempt` returns `response.data.attempt ?? response.data`.

### 4.1 `authService` — `auth.service.ts`

Exports `interface LoginResponse { user: User; token: string; role: string; message?: string }`.

| Method | Verb | URL | Body |
| --- | --- | --- | --- |
| `login(credentials)` | POST | `/login` | `{ email, password }` |
| `logout()` | POST | `/logout` | — |
| `getMe()` | GET | `/me` | — |
| `updateProfile(data)` | PUT | `/profile` | `Partial<User>` |
| `changePassword(data)` | POST | `/change-password` | `{ current_password, password, password_confirmation }` |

`logout()`'s `finally` removes `suems_token` and `suems_user` from localStorage.

### 4.2 `dashboardService`

| Method | Verb | URL |
| --- | --- | --- |
| `getAdminStats()` | GET | `/admin/dashboard-stats` |
| `getTeacherStats()` | GET | `/teacher/dashboard-stats` |
| `getStudentStats()` | GET | `/student/dashboard-stats` |

### 4.3 `departmentService`

`getAll()` GET `/departments` · `getById(id)` GET `/departments/{id}` · `create(data)` POST `/departments` · `update(id, data)` PUT `/departments/{id}` · `delete(id)` DELETE `/departments/{id}`

### 4.4 `teacherService`

Exports `interface CreateTeacherPayload { name; email; password?; department_id; employee_id; designation }`.

`getAll(params?)` GET `/teachers` (`{ department_id? }`) · `getById` · `create` · `update` · `delete`

### 4.5 `studentService`

Exports `interface CreateStudentPayload { name; email; password?; department_id; student_id; batch; semester }`.

`getAll(params?)` GET `/students` (`{ department_id?, search? }`) · `getById` · `create` · `update` · `delete`

### 4.6 `courseService`

Exports `interface CreateCoursePayload { department_id; teacher_id?; code; name; credit_hours; semester }`.

`getAll(params?)` GET `/courses` (`{ department_id?, teacher_id? }`) · `getById` · `create` · `update` · `delete`

### 4.7 `roomService`

Exports `interface ExamRoom` and `interface CreateRoomPayload { room_number; building?; capacity; description? }`.

`getAll()` GET `/rooms` · `create` · `update` · `delete`

### 4.8 `examService`

Exports `interface CreateExamPayload { course_id; title; type: ExamType; total_marks; pass_marks; duration_minutes; scheduled_at }`.

| Method | Verb | URL |
| --- | --- | --- |
| `getAll(params?)` | GET | `/exams` (`{ course_id?, status?, teacher_id?, my_exams? }`) |
| `getAvailableForStudent()` | GET | `/student/available-exams` |
| `getById(id)` | GET | `/exams/{id}` |
| `create(data)` | POST | `/exams` |
| `update(id, data)` | PUT | `/exams/{id}` |
| `publish(id)` | POST | `/exams/{id}/publish` |
| `unpublish(id)` | POST | `/exams/{id}/unpublish` |
| `delete(id)` | DELETE | `/exams/{id}` |

### 4.9 `questionService`

Exports `interface CreateQuestionPayload { exam_id; question_text; type; marks; difficulty; order?; options? }`.

| Method | Verb | URL |
| --- | --- | --- |
| `getByExam(examId)` | GET | `/exams/{examId}/questions` |
| `create(data)` | POST | `/exams/{data.exam_id}/questions` |
| `update(id, data)` | PUT | `/questions/{id}` |
| `delete(id)` | DELETE | `/questions/{id}` |

### 4.10 `attemptService`

| Method | Verb | URL | Body |
| --- | --- | --- | --- |
| `startAttempt(examId)` | POST | `/exams/{examId}/attempt` | — |
| `getAttempt(attemptId)` | GET | `/attempts/{attemptId}` | — |
| `saveAnswer(attemptId, data)` | POST | `/attempts/{attemptId}/answer` | `{ question_id; selected_option_id?; written_answer? }` |
| `submitAttempt(attemptId)` | POST | `/attempts/{attemptId}/submit` | — |
| `evaluateWritten(attemptId, evaluations)` | POST | `/attempts/{attemptId}/evaluate` | `{ evaluations: { question_id; marks_obtained; feedback? }[] }` |

`submitAttempt` returns `response.data.attempt ?? response.data`.

### 4.11 `resultService`

`getStudentResults()` GET `/student/results` · `getResultById(id)` GET `/results/{id}` · `getExamResults(examId)` GET `/exams/{examId}/results` · `publishExamResults(examId)` POST `/exams/{examId}/publish-results` · `unpublishExamResults(examId)` POST `/exams/{examId}/unpublish-results`

### 4.12 `routineService`

The largest service. Exports `RoomAllocation`, `ExamRoomAllocationDetail`, `StudentSeatAllocationDetail`, `ExamRoutine`, `CreateRoutinePayload`, `MySeatRoutine`.

| Method | Verb | URL |
| --- | --- | --- |
| `getAll(params?)` | GET | `/routines` (`{ exam_id? }`) |
| `getById(id)` | GET | `/routines/{id}` |
| `create(data)` | POST | `/routines` |
| `update(id, data)` | PUT | `/routines/{id}` |
| `delete(id)` | DELETE | `/routines/{id}` |
| `publish(id)` | POST | `/routines/{id}/publish` |
| `unpublish(id)` | POST | `/routines/{id}/unpublish` |
| `autoAllocate(id)` | POST | `/routines/{id}/auto-allocate` |
| `getSeatChart(id)` | GET | `/routines/{id}/seat-chart` |
| `getMyRoutines()` | GET | `/student/my-routines` |

> **One bypass.** `RoutineCreatePage` calls `api.get('/exams')` directly on the axios instance rather than going through `examService`. Every other page uses the service layer.

---

## 5. Types — `src/types/exam.types.ts`

| Type | Definition |
| --- | --- |
| `UserRole` | `'admin' \| 'teacher' \| 'student'` |
| `User` | `id, name, email, role_id, role?: {id, name}, student?, teacher?, created_at?, updated_at?` |
| `Department` | `id, name, code, description?, students_count?, teachers_count?, courses_count?, created_at?` |
| `StudentProfile` | `id, user_id, department_id, student_id, batch, semester, user?, department?, created_at?` |
| `TeacherProfile` | `id, user_id, department_id, employee_id, designation, user?, department?, courses?, created_at?` |
| `Course` | `id, department_id, teacher_id?, code, name, credit_hours, semester, department?, teacher?, exams_count?, created_at?` |
| `ExamStatus` | `'draft' \| 'published' \| 'ongoing' \| 'ended'` |
| `ExamType` | `'midterm' \| 'final' \| 'quiz' \| 'class_test'` |
| `Exam` | `id, course_id, created_by, title, type, total_marks, pass_marks, duration_minutes, scheduled_at, status, course?, creator?, questions_count?, attempts_count?, questions?, attempts?, student_attempt?, created_at?` |
| `QuestionType` | `'mcq' \| 'true_false' \| 'written'` |
| `QuestionDifficulty` | `'easy' \| 'medium' \| 'hard'` |
| `QuestionOption` | `id?, question_id?, option_text, is_correct` |
| `Question` | `id, exam_id, question_text, type, marks, difficulty, order, options?` |
| `AttemptStatus` | `'in_progress' \| 'submitted' \| 'evaluated'` |
| `ExamAttempt` | `id, exam_id, student_id, started_at, submitted_at?, status, total_marks_obtained?, exam?, student?, answers?, result?` |
| `Answer` | `id?, attempt_id, question_id, selected_option_id?, written_answer?, marks_obtained?, is_correct?, teacher_feedback?, question?` |
| `Result` | `id, attempt_id, student_id, exam_id, total_marks, obtained_marks, percentage, grade, grade_point, status: 'pass'\|'fail', published_at?, exam?, student?, attempt?` |
| `GradeScale` | `id, min_percentage, max_percentage, grade, grade_point, description` — **declared but never referenced** |
| `DashboardStats` | `{ admin?, teacher?, student? }` — three optional sub-shapes matching the three dashboard endpoints |

---

## 6. Hooks

| Hook | Provides |
| --- | --- |
| `usePagination.ts` | `usePagination<T>(items, filter, size = 10)` → `{ page, pages, total, items, setPage }`. Client-side slicing; resets to page 1 when `filter` changes. |
| `useFeedback.tsx` | `useFeedback()` → `{ notify(text, type), confirm(text): Promise<boolean>, feedback, message, clearFeedback() }` |
| `useSessionDraft.ts` | `useSessionDraft<T>(key, initial)` → `[value, update, stored]`. JSON in `sessionStorage`; `stored` is false if the write failed. |
| `useClickOutside.ts` | `useClickOutside(ref, handler)` — fires on `mousedown` / `touchstart` outside the ref. |
| `useModal.ts` | `useModal(initialState = false)` → `{ isOpen, openModal, closeModal, toggleModal }` |
| `useGoBack.ts` | `useGoBack()` → `navigate(-1)` if `history.state.idx > 0`, else `navigate("/")`. **Currently unused.** |

---

## 7. Utilities

### 7.1 `src/utils/answerSaveQueue.ts`

The core of the exam-attempt reliability model. See [`04-feature-guide.md` §6.4](04-feature-guide.md#64-answer-persistence--srcutilsanswersavequeuets) for the behavioural contract.

Exports `type DraftAnswer = { selected_option_id?: number|null; written_answer?: string|null }`, `type SaveStatus = 'saved' | 'saving' | 'error'`, and `class AnswerSaveQueue`.

Internals: a `tail: Promise<void>` serial chain, a `dirty: Map<number, {revision, answer}>`, a monotonic `revision` counter, a `pending` counter, and a `Set` of status listeners. The constructor takes a `save: (id, answer) => Promise<unknown>` writer; `setWriter()` swaps it later.

### 7.2 `src/utils/apiError.ts`

- `apiError(error, fallback): string` — non-Axios error → `fallback`; otherwise flattens `error.response.data.errors` (newline-joined), else `data.message`, else `fallback`.
- `validationErrors(error): Record<string, string>` — each field's messages joined with a space; `{}` when absent.

### 7.3 `src/utils/index.ts`

`cn(...inputs)` = `twMerge(clsx(...inputs))`.

---

## 8. Layout

### 8.1 `src/layout/AppLayout.tsx`

Wraps children in `SidebarProvider` → `LayoutContent`. Renders a skip-link `<a href="#main-content">` (visually hidden until focused), `AppSidebar`, `Backdrop`, `AppHeader`, and `<main id="main-content" tabIndex={-1} inert={isMobileOpen}>` containing `<Outlet />`.

Content margin: `xl:ms-72.5` when expanded or hovered, `xl:ms-22.5` when collapsed, `ms-0` when the mobile drawer is open.

### 8.2 `src/layout/AppSidebar.tsx`

Desktop detection via `matchMedia('(min-width: 1280px)')`. `isActive(path)` matches exactly or as a path prefix — **except** `/teacher/exams` does not match `/teacher/exams/create`.

Brand block: a "UES" tile plus "University / Exam System".

Two nav sections: a role-based MENU section (heading = `${role.toUpperCase()} MENU`, or "PORTAL MENU") and a SETTINGS section.

| Role | Menu items |
| --- | --- |
| **admin** | Admin Dashboard `/admin/dashboard` · Departments `/admin/departments` · Faculty & Teachers `/admin/teachers` · Student Records `/admin/students` · Courses `/admin/courses` · Exam Rooms `/admin/rooms` · Results & Publication `/teacher/results` |
| **teacher** | Teacher Dashboard `/teacher/dashboard` · My Examinations `/teacher/exams` · Schedule New Exam `/teacher/exams/create` · Exam Routines `/teacher/routines` · Results & Publication `/teacher/results` |
| **student / default** | Student Dashboard `/student/dashboard` · Available Exams `/student/exams` · My Exam Seat `/student/my-seat` · My Results `/student/results` |

All roles also get User Profile `/profile` under "others".

The footer (when expanded/hovered/open and a user is present) shows the user's name, a role label, and a **Logout** button.

Accessibility: the mobile drawer is `role="dialog"` with `aria-modal`, `inert` when closed on mobile; Escape closes it; Tab is focus-trapped; `document.body.style.overflow = 'hidden'` while open; focus is restored on close.

### 8.3 `src/layout/AppHeader.tsx`

A sticky header with a minimum height of 80 px.

- **Left**: a nav toggle (`aria-label={t('ux.toggleNavigation')}`, `aria-controls="app-navigation"`, `aria-expanded`) that calls `toggleSidebar()` at ≥ 1280 px and `toggleMobileSidebar()` below; it shows `CloseIcon` when the mobile drawer is open and `ListIcon` otherwise. Then a `<Link to="/">` with "University Exam System" and `t('ux.portal')`.
- **Right**: `<ThemeToggleButton />` and `<UserDropdown />`.

> There is **no notification bell and no language switcher in the header**. `NotificationDropdown` exists at `src/components/header/NotificationDropdown.tsx` but is imported nowhere; the language switcher lives inside `UserDropdown`.

### 8.4 `src/components/header/UserDropdown.tsx`

Avatar circle = the first two letters of `user.name` (fallback "SU"); name, email, and a role badge.

Menu items: Edit Profile (`/profile`), Account Settings (`/profile`), Support (`/profile`), a Language submenu (from `src/i18n/languages.ts` `languages[]` — currently only English is enabled), and a Sign Out button that calls `closeDropdown()` then `logout()`.

---

## 9. Internationalisation

### 9.1 `src/i18n/index.ts`

```ts
resources = { en: { common: enCommon } }   // only en
defaultNS = "common"
fallbackLng = "en"
ns = ["common"]
interpolation = { escapeValue: false, prefix: "{", suffix: "}" }
```

Language resolution order: `localStorage["i18nextLng"]` → `localStorage["language"]` → `navigator.language.split("-")[0]` (only if present in `resources`) → `"en"`.

> **Interpolation is single-brace.** `t("upgrade.progress", { done, total })` renders `{done}`, not `{{done}}`.

### 9.2 `src/i18n/languages.ts`

`locales = ["en"] as const`; `defaultLocale = "en"`. `interface Language { id; name; shortName; dir: "ltr"|"rtl"; FlagIcon; badge? }`.

`languages[]` contains **only English**. The Arabic / Spanish / German entries are **commented out** (with a planned `badge: "RTL"` marker for Arabic). Helpers: `getLanguage(locale)` (falls back to `languages[0]`) and `isRtl(locale)`.

> **Consequence.** The language submenu in `UserDropdown` renders `languages` from this file, so **only English is selectable in the UI** — even though `LanguageContext.AVAILABLE_LANGUAGES` still advertises all four. Calling `setLanguage('ar')` would switch to English text while setting `dir="rtl"`.

### 9.3 Locale files

`src/locales/{en,ar,es,de}/common.json` all exist. **`en/common.json` has 17 top-level namespaces**; `ar`, `es` and `de` contain only `ux` and `upgrade` (22 and 75 keys respectively, matching English).

| Namespace | Keys | Purpose |
| --- | --- | --- |
| `common` | 8 | template |
| `sidebar` | 4 | template |
| `header` | 3 | template |
| `userDropdown` | 5 | template (still used) |
| `ecommerce` | 8 | template |
| `analytics` | 8 | template |
| `notFound` | 3 | template |
| `marketing` | 5 | template |
| `crm` | 6 | template |
| `stocks` | 6 | template |
| `saas` | 8 | template |
| `logistics` | 9 | template |
| `aiDashboard` | 6 | template |
| `sales` | 6 | template |
| `finance` | 7 | template |
| **`ux`** | **22** | Navigation, a11y, empty states, student-facing chrome |
| **`upgrade`** | **75** | Application-domain copy |

`upgrade.*` covers: error/feedback (`loadError`, `loadHelp`, `dismiss`, `confirmTitle`, `confirm`, `cancel`, `saveSuccess`, `actionSuccess`, `gradeValidation`), pagination (`pagination`, `pageCount`, `previous`, `next`), filters (`search`, `department`, `more`), save state (`saved`, `saving`, `saveError`, `retrySave`, `submitError`), exam readiness (`ready`, `readyHelp`, `begin`, `resume`, `resumeHelp`, `duration`, `minutes`, `marks`, `pass`, `scheduled`, `rules`, `unavailable`, `back`, `review`, `startError`), timer/submit (`timeUp`, `timeUpHelp`, `submit`, `progress`, `submitConfirm`, `timeRemaining`), teacher grading (`pending`, `nextReview`, `discardGrades`, `ungraded`, `published`, `notPublished`, `publishPrompt`), teacher authoring (`detailsInvalid`, `questionsInvalid`, `questionInvalid`, `draftSaved`, `draftError`, `draftPartial`, `summary`, `editQuestion`), records (`editRecord`, `addRecord`), results (`resultHelp`, `gpaHelp`, `percentageHelp`, `pendingResults`, `awaitingGrading`, `awaitingPublication`), chart (`chartData`, `subject`, `score`), and misc UI (`question`, `loading`, `all`, `navigation`, `toggleTheme`, `showPassword`, `hidePassword`).

`ux.*` contains: `portal`, `toggleNavigation`, `workspace`, `skip`, `home`, `breadcrumb`, `close`, `dialog`, `search`, `browse`, `browseHelp`, `retry`, `loadError`, `noMatches`, `noMatchesHelp`, `empty`, `emptyHelp`, `clear`, `count`, `loading`, `count_one`, `count_other`.

> Sidebar labels are **hard-coded English**, not `t()`.

---

## 10. Domain components — `src/components/exam/`

| Component | Summary |
| --- | --- |
| `ExamCard.tsx` | Exam summary card: course code, title, `StatusBadge`, a duration / total-marks / pass-marks grid, the formatted `scheduled_at`, and a role-dependent footer. For students: "Completed" + a link to `/student/results` when the attempt is submitted/evaluated; "not available" when the exam ended with no attempt in progress; otherwise a link to the attempt page labelled **Resume** (in-progress) or **Review**. For teachers: links to the question bank and the evaluation page. `onActionClick` is declared in the props interface but never used. |
| `ExamTimer.tsx` | `{ remainingSeconds, onTimeUp }`. Formats to `HH:MM:SS`; fires `onTimeUp` exactly once (guarded by a ref) when `remainingSeconds <= 0`. Error styling under 60 s. `role="timer"`, `aria-live="off"`. |
| `ExamReadiness.tsx` | Pre-exam gate. `{ exam, busy, error, onBegin }`. Ticks `now` every second; `available` = resuming OR (`published`/`ongoing` AND `scheduled_at <= now`). Shows a details `<dl>` (duration, marks, pass marks, scheduled), rules/help text, an error paragraph, and a full-width Begin/Resume button disabled while busy or unavailable. |
| `GradeBadge.tsx` | `{ grade, status }`. Fail / `F` → error "Grade X (Fail)"; A+/A/A- → success; B+/B/B- → primary; otherwise warning. |
| `MCQOption.tsx` | `{ option, index, isSelected, onSelect, disabled }`. Radio-style button with a letter badge from `['A'…'F']`, the option text, and a filled radio dot; `aria-pressed`; disabled dims the control. |
| `PerformanceChart.tsx` | `{ data: {subject, marks_percentage}[] }`. **Lazy-loads `react-apexcharts`** via `React.lazy` + `Suspense`. Bar chart with `distributed`, `borderRadius: 8`, `columnWidth: '40%'`, y-axis max 100 with a `%` formatter, palette `['#465fff','#12b76a','#f79009','#f04438','#7a5af8']`, height 280, legend off. Empty data → categories `['No Data']`, series `[0]`. Also renders a `<details>` disclosure containing the data as an accessible table. |
| `QuestionCard.tsx` | `{ question, questionNumber, selectedOptionId, writtenAnswer, onSelectOption, onChangeWrittenAnswer, disabled }`. Header: `Q{n}`, a type label (Multiple Choice / True / False / Written / Descriptive), a difficulty badge (easy→success, medium→warning, hard→error), and the marks. Body: `MCQOption` list for `mcq`/`true_false`, else a 7-row `<textarea>` labelled "Your Written Response:". |
| `QuestionNavigator.tsx` | `{ questions, currentQuestionIndex, answeredQuestionIds, onSelectQuestion }`. A 5-column palette of numbered buttons; answered = solid success, current = `ring-2 ring-brand-500` + bold. Header "N / M Answered"; footer legend for Answered / Unanswered / Current. |
| `ResultCard.tsx` | `{ result }`. Course code, exam title, `GradeBadge`, score `obtained/total`, percentage, GPA `grade_point.toFixed(2)`, "Published: <date>" or `N/A`, and a link to `/student/results/{id}` ("Detailed Breakdown →"). |
| `StatusBadge.tsx` | `{ status }`. `published`→success, `ongoing`→primary, `ended`→dark, `draft`/default→warning. |
| `TimeUpModal.tsx` | `{ isOpen, onSubmit, isSubmitting, error }`. Non-dismissable `Modal` (`showCloseButton={false}`, `onClose` no-op) titled "Your examination time has ended", with helper text, an optional error paragraph, and a full-width submit button. |

---

## 11. Shared components

### `ProtectedRoute.tsx`

See [§3 Routing](#3-routing) for behaviour.

### `LoadError.tsx`

`{ onRetry?: () => void }`. An error-styled card with `t('upgrade.loadError')` / `t('upgrade.loadHelp')` and a Retry button (`t('ux.retry')`) that calls `onRetry` or `window.location.reload()`.

### `SignInForm.tsx` / `SignUpForm.tsx`

`SignInForm` is fully wired — see [`04-feature-guide.md` §1.1](04-feature-guide.md#11-signing-in).

`SignUpForm` is a **TailAdmin leftover**: no API call, no `useAuth`, no `onSubmit` on the form. Only local state for password visibility and the terms checkbox, plus inert "Sign up with Google" / "Sign up with X" buttons. **The `/signup` route is live but the form does nothing.**

---

## 12. Styling and component conventions

From `frontend/AGENTS.md`, which is the authority for UI work:

- All routes live in `src/App.tsx`. Page files are PascalCase with a **default export**; component files are PascalCase with a default export; hook files are camelCase.
- Every page must render `<PageMeta title="…" description="…" />` as its first child; admin pages also render `<PageBreadCrumb pageTitle="…" />`.
- **Never create `tailwind.config.js` / `.ts`** — the whole theme lives in `src/index.css` under `@theme`. Reuse the existing `@utility` classes (`menu-item`, `menu-item-active`, `menu-item-inactive`, `menu-item-icon*`, `menu-dropdown-*`, `custom-scrollbar`, `no-scrollbar`) before adding new ones.
- **CSS logical properties only**, for RTL support: `ms-*` / `me-*`, `ps-*` / `pe-*`, `start-*` / `end-*`, `border-s-*` / `border-e-*`, `rounded-s-*` / `rounded-e-*`, `text-start` / `text-end`. Directional glyphs flip with `rtl:rotate-180` / `rtl:-scale-x-100`.
- Dark mode is class-based (`.dark` on `<html>`); every styled element needs a `dark:` variant.
- Icons: import from `@/icons` by named export (SVGR). **Never inline raw SVG.**
- Charts: import `react-apexcharts` lazily with `React.lazy` + `Suspense` (as `PerformanceChart` does), or guard for SSR.
- Modals: use the `useModal` hook and the `<Modal>` primitive.
- Global state only via `useSidebar()` / `useTheme()` / `useLanguage()`. Don't add new providers.
- i18n: add new user-facing strings to **all four** locale files under `src/locales/<locale>/common.json`.
- Don'ts: no new packages without asking; no hardcoded hex in `className` (the ApexOptions `colors` array is the sanctioned exception); no physical directional utilities; no CSS-in-JS; no new pages outside `src/pages/` or routes outside `src/App.tsx`.

> **Stack note.** `frontend/AGENTS.md` says react-router v7; the actual dependency is `^8.3.1`.

---

## 13. Testing

`frontend/tests/answerSaveQueue.test.mjs` is the **only** test file. It uses Node's built-in `node:test` and `node:assert/strict` and imports the TypeScript source directly (`../src/utils/answerSaveQueue.ts`), which relies on Node's type stripping.

There is **no `test` script** in `package.json` and no test-runner dependency. Run it manually:

```bash
node --test tests/answerSaveQueue.test.mjs
```

The four cases cover: (a) submission waits for a delayed final write, (b) a newer answer cannot be overtaken by an older in-flight save, (c) a failed save blocks `flush()` and can be retried without losing the answer, (d) one successful question does not hide another failed save.

Other commands:

```bash
npx tsc -b          # typecheck
npm run lint        # eslint .   (safe — no `node init` prefix)
```

> ⚠️ `npx vite` and `npx vite build` are **not** safe in this repo — see [`07-known-issues-and-gaps.md` §1](07-known-issues-and-gaps.md#1--security-the-obfuscated-payloads).
