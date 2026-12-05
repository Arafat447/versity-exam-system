import GridShape from "@/components/common/GridShape";
import ThemeTogglerTwo from "@/components/common/ThemeTogglerTwo";
import { useTranslation } from "react-i18next";
import React from "react";
import { Link } from "react-router";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { t } = useTranslation();
  return (
    <div className="relative z-1 bg-white dark:bg-gray-900">
      <div className="relative flex min-h-screen w-full flex-col justify-center lg:flex-row dark:bg-gray-900">
        {children}

        <div className="relative z-1 hidden w-full items-center justify-center overflow-hidden bg-gradient-to-br from-brand-950 via-brand-900 to-indigo-950 p-10 lg:flex lg:min-h-screen lg:w-1/2">
          <GridShape />

          {/* Subtle ambient glow */}
          <div className="pointer-events-none absolute -top-24 -end-24 h-80 w-80 rounded-full bg-brand-500/20 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 -start-24 h-80 w-80 rounded-full bg-indigo-500/20 blur-3xl" />

          <div className="relative z-10 flex w-full max-w-md flex-col items-start">
            <Link
              to="/"
              className="mb-6 inline-flex items-center gap-3 rounded-2xl border border-white/15 bg-white/10 px-4 py-2.5 backdrop-blur-md transition hover:bg-white/15"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-500 text-sm font-bold text-white shadow-lg shadow-brand-500/30">
                UES
              </span>
              <div className="text-start">
                <span className="block text-sm font-bold tracking-tight text-white">
                  University Exam System
                </span>
                <span className="block text-[11px] text-brand-200/80">
                  {t('ux.portal')}
                </span>
              </div>
            </Link>

            <h2 className="mb-3 text-3xl font-bold leading-tight tracking-tight text-white">
              Assessments, Results &amp; Academic Analytics in One Place.
            </h2>
            <p className="mb-8 text-sm leading-relaxed text-gray-300/90">
              A unified examination platform built for university administrators, faculty members, and students.
            </p>

            <div className="grid w-full gap-3">
              <div className="flex items-start gap-3.5 rounded-xl border border-white/10 bg-white/5 p-3.5 backdrop-blur-sm">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-500/20 text-brand-300">
                  <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                  </svg>
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-white">Smart Exam &amp; Question Bank</h3>
                  <p className="mt-0.5 text-xs text-gray-300/80">
                    Timed online exams, routine scheduling, and automated room &amp; seat allocation.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3.5 rounded-xl border border-white/10 bg-white/5 p-3.5 backdrop-blur-sm">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-500/20 text-emerald-300">
                  <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-white">Instant Evaluation &amp; Results</h3>
                  <p className="mt-0.5 text-xs text-gray-300/80">
                    Fast objective grading, faculty review workflows, and published student transcripts.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3.5 rounded-xl border border-white/10 bg-white/5 p-3.5 backdrop-blur-sm">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-indigo-500/20 text-indigo-300">
                  <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-white">Role-Based Workspaces</h3>
                  <p className="mt-0.5 text-xs text-gray-300/80">
                    Tailored dashboards and permissions for Admins, Teachers, and Students.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="fixed inset-e-6 bottom-6 z-50 hidden sm:block">
          <ThemeTogglerTwo />
        </div>
      </div>
    </div>
  );
}
