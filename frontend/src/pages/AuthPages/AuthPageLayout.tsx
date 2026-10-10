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
    <div className="relative min-h-screen w-full bg-white dark:bg-gray-900">
      <div className="flex min-h-screen w-full flex-col lg:flex-row">
        {/* Left Side: Form Container */}
        <div className="flex w-full flex-1 flex-col justify-center px-6 py-10 sm:px-10 lg:w-1/2 lg:px-12 xl:px-16">
          <div className="mx-auto w-full max-w-md">
            {children}
          </div>
        </div>

        {/* Right Side: University Branding & Feature Showcase */}
        <div className="relative hidden w-full lg:flex lg:w-1/2 min-h-screen flex-col justify-between overflow-hidden bg-gradient-to-br from-[#070b1c] via-[#0f1738] to-[#1e1b4b] p-10 xl:p-14 text-white">
          {/* Subtle Background Glows & Grid */}
          <div className="pointer-events-none absolute -top-32 -right-32 h-96 w-96 rounded-full bg-brand-500/20 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-32 -left-32 h-96 w-96 rounded-full bg-indigo-600/20 blur-3xl" />
          <div className="pointer-events-none absolute inset-0 opacity-20">
            <GridShape />
          </div>

          {/* Top Brand Header */}
          <div className="relative z-10 flex items-center justify-between">
            <Link to="/" className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-tr from-brand-600 to-indigo-500 text-white font-black text-lg shadow-lg shadow-brand-500/30">
                SU
              </div>
              <div>
                <span className="text-xl font-bold tracking-tight text-white block">SUEMS</span>
                <span className="text-xs text-white/60 tracking-wider uppercase font-medium">Smart Exam System</span>
              </div>
            </Link>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-400">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
              Online Portal Active
            </span>
          </div>

          {/* Center Showcase */}
          <div className="relative z-10 my-auto py-8">
            <div className="inline-flex items-center gap-2 rounded-lg border border-white/10 bg-white/10 px-3 py-1.5 text-xs font-medium text-white/90 backdrop-blur-sm mb-4">
              🎓 Academic Examination Platform
            </div>

            <h2 className="text-3xl xl:text-4xl font-extrabold tracking-tight text-white leading-tight mb-3">
              Next-Gen Digital Testing & Examination Platform
            </h2>

            <p className="text-sm xl:text-base text-white/70 max-w-lg mb-8 leading-relaxed">
              Automating university assessments, instant question grading, secure proctored environments, and transparent student performance analytics.
            </p>

            {/* Feature Cards */}
            <div className="grid gap-3.5 max-w-lg">
              <div className="flex items-start gap-3.5 rounded-2xl border border-white/10 bg-white/[0.04] p-3.5 backdrop-blur-sm hover:bg-white/[0.07] transition">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-500/20 text-brand-300 border border-brand-500/30 text-lg">
                  ⚡
                </div>
                <div>
                  <h4 className="text-sm font-semibold text-white">Instant Automated Evaluation</h4>
                  <p className="text-xs text-white/60 mt-0.5">Automated scoring for MCQs, customizable rubrics for written questions, and instant GPA grading.</p>
                </div>
              </div>

              <div className="flex items-start gap-3.5 rounded-2xl border border-white/10 bg-white/[0.04] p-3.5 backdrop-blur-sm hover:bg-white/[0.07] transition">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-purple-500/20 text-purple-300 border border-purple-500/30 text-lg">
                  🛡️
                </div>
                <div>
                  <h4 className="text-sm font-semibold text-white">Secure Exam Environments</h4>
                  <p className="text-xs text-white/60 mt-0.5">Live synchronized countdown timers, auto-save heartbeat sync, and scheduled attempt windows.</p>
                </div>
              </div>

              <div className="flex items-start gap-3.5 rounded-2xl border border-white/10 bg-white/[0.04] p-3.5 backdrop-blur-sm hover:bg-white/[0.07] transition">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-lg">
                  📊
                </div>
                <div>
                  <h4 className="text-sm font-semibold text-white">Multi-Role Academic Control</h4>
                  <p className="text-xs text-white/60 mt-0.5">Role-tailored interfaces for University Admins, Faculty Instructors, and Students.</p>
                </div>
              </div>
            </div>

            {/* Quick Metrics Bar */}
            <div className="mt-8 flex flex-wrap items-center gap-6 pt-6 border-t border-white/10">
              <div>
                <div className="text-xl font-bold text-white">100%</div>
                <div className="text-xs text-white/50">Digital Workflows</div>
              </div>
              <div className="h-7 w-px bg-white/10" />
              <div>
                <div className="text-xl font-bold text-white">12+</div>
                <div className="text-xs text-white/50">Departments</div>
              </div>
              <div className="h-7 w-px bg-white/10" />
              <div>
                <div className="text-xl font-bold text-white">Real-Time</div>
                <div className="text-xs text-white/50">Grading Engine</div>
              </div>
            </div>
          </div>

          {/* Bottom Footer */}
          <div className="relative z-10 flex items-center justify-between text-xs text-white/50 pt-4 border-t border-white/10">
            <span>© 2026 Smart University Examination System</span>
            <span className="flex items-center gap-1.5">
              <span className="inline-block h-2 w-2 rounded-full bg-emerald-400" />
              Demo Edition
            </span>
          </div>
        </div>

        {/* Theme Switcher */}
        <div className="fixed inset-e-6 bottom-6 z-50 hidden sm:block">
          <ThemeTogglerTwo />
        </div>
      </div>
    </div>
  );
}

