# Design and usability review

Reviewed on 23 September 2026. Source review covers the shared application shell, authentication, admin management, teacher exam creation/listing/questions/evaluation/results, and student dashboard/exam/results flows. Browser verification covers the student demo dashboard and exam browsing; other roles and all responsive sizes still need interactive acceptance testing.

## Implemented in this update

- Replaced the header's nonfunctional search and sample notifications with a compact SUEMS identity and account controls.
- Improved shared page headings, breadcrumbs, background, spacing, and narrow-screen content sizing.
- Corrected duplicate navigation highlighting for exam creation, added accessible names to collapsed links, and fixed the tablet backdrop breakpoint.
- Added Escape dismissal and scroll locking to mobile navigation.
- Added visible keyboard focus, a skip-to-content link, reduced-motion support, form hint associations, and dialog focus containment/restoration.
- Redesigned student exam browsing with guidance, a persistent search label, result counts, clear search, distinct empty/search/error states, and retry.
- Made exam titles readable without single-line truncation and improved metadata contrast.
- Replaced remaining template authentication page metadata and shared authentication-layout branding.

## Remaining improvements, in priority order

| Priority | Area | Finding and recommended change |
| --- | --- | --- |
| High | Taking exams | Answer-save failures are only logged. Show saving/saved/failed states and a retry action. Await outstanding saves before submission; the current submit handler calls the written-answer save without awaiting it. Verify with delayed and failed network requests. |
| High | Dashboards and record lists | Many failed requests are logged and then shown as zero counts or empty records. Add explicit error states and retry to admin/teacher dashboards, student results, and management lists. |
| High | Forms and grading | Browser alerts interrupt editing. Add field-level validation and persistent success/error messages; retain entered values after failure. Disable repeated save/publish actions while pending. |
| High | Exam readiness | Review Start/Resume visibility against schedule, status, and attempts. Provide a readiness screen describing duration, marks, and submission rules before starting the timed attempt. |
| Medium | Admin tables | Departments, courses, faculty, and students need consistent search labels, result counts, empty states, and pagination for larger datasets. Test narrow-screen action access. |
| Medium | Teacher exam list | Too many equally weighted row actions compete. Keep the next primary action visible and group secondary actions; separate destructive actions. |
| Medium | Exam creation and question bank | Add clearer step completion, inline validation, question totals, and a summary before publishing. Preserve drafts when navigating away. |
| Medium | Evaluation and publication | Clarify grading progress, ungraded answers, publication status, and the next submission to review. Use an accessible confirmation with the affected exam and student count. |
| Medium | Student results | Distinguish pending grading from unpublished results; explain grade and GPA calculations and offer accessible tabular alternatives to charts. |
| Medium | Authentication and profile | Audit label associations, password visibility controls, autofill, and account-action feedback. Keep demo entry points clearly distinguished from normal sign-in. |
| Medium | Accessibility | Finish keyboard testing of mobile drawer and account menu, audit small text contrast and touch targets, and supply specific accessible titles to each shared dialog. |
| Medium | Localization | The actual app loads English only. New keys exist in all four instructed locale files with English fallback copy; translated dictionaries and language registration are still needed before claiming multilingual support. |
| Medium | Performance | The production JavaScript bundle is approximately 1.55 MB before compression. Split routes and lazily load large chart features to improve initial loading. |

## Validation

- Production build and TypeScript passed after the component changes.
- Focused lint passed for the updated shell, breadcrumb, input, modal, student exam browser, and authentication layout.
- Full-project lint reports issues in existing application code (including explicit any types and effect patterns); this update is not a full lint cleanup.
- Live student demo sign-in succeeded. Visually inspected the redesigned exam page; verified search produces the no-matches guidance and Clear search restores the exam card.
- No exams were started, submitted, graded, published, or deleted during verification.
