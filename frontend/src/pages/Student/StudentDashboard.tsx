import { useTranslation } from 'react-i18next';
import LoadError from '@/components/common/LoadError';
import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import PageMeta from '@/components/common/PageMeta';
import PageBreadCrumb from '@/components/common/PageBreadCrumb';
import { dashboardService } from '@/services/dashboard.service';
import type { DashboardStats } from '@/types/exam.types';
import PerformanceChart from '@/components/exam/PerformanceChart';
import GradeBadge from '@/components/exam/GradeBadge';

export default function StudentDashboard() {
  const { t } = useTranslation();
  const [stats, setStats] = useState<DashboardStats['student'] | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    dashboardService.getStudentStats()
      .then((data) => setStats(data))
      .catch(() => setLoadError(true))
      .finally(() => setLoading(false));
  }, []);

  if (loadError) return <LoadError />;

  return (
    <>
      <PageMeta
        title="Student Portal Dashboard | Smart University Exam System"
        description="Student dashboard for taking exams, tracking performance, and viewing academic results"
      />
      <PageBreadCrumb pageTitle="Student Dashboard" />
      <p className="mb-6 rounded-xl border border-brand-200 bg-brand-50 p-4 text-sm leading-relaxed text-brand-800 dark:border-brand-900 dark:bg-brand-950 dark:text-brand-200">{t('upgrade.gpaHelp')}</p>

      {loading ? (
        <div className="flex items-center justify-center p-12">
          <div className="w-8 h-8 border-4 border-brand-500 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : (
        <div className="space-y-6">
          {/* Top Metric Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white dark:bg-gray-800 p-5 rounded-2xl border border-gray-200/80 dark:border-gray-700/80 shadow-xs">
              <span className="text-xs font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider block mb-1">
                Upcoming Exams
              </span>
              <div className="flex items-baseline justify-between">
                <h3 className="text-2xl font-bold text-brand-600 dark:text-brand-400">
                  {stats?.upcoming_exams_count || 0}
                </h3>
                <Link to="/student/exams" className="text-xs font-semibold text-brand-500 hover:text-brand-600">
                  View All →
                </Link>
              </div>
            </div>

            <div className="bg-white dark:bg-gray-800 p-5 rounded-2xl border border-gray-200/80 dark:border-gray-700/80 shadow-xs">
              <span className="text-xs font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider block mb-1">
                Completed Exams
              </span>
              <div className="flex items-baseline justify-between">
                <h3 className="text-2xl font-bold text-gray-800 dark:text-white/90">
                  {stats?.completed_exams_count || 0}
                </h3>
                <Link to="/student/results" className="text-xs font-semibold text-brand-500 hover:text-brand-600">
                  Results →
                </Link>
              </div>
            </div>

            <div className="bg-white dark:bg-gray-800 p-5 rounded-2xl border border-gray-200/80 dark:border-gray-700/80 shadow-xs">
              <span className="text-xs font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider block mb-1">
                Average Exam GPA
              </span>
              <div className="flex items-baseline justify-between">
                <h3 className="text-2xl font-bold text-success-600 dark:text-success-400">
                  {(stats?.average_gpa || 0).toFixed(2)}
                </h3>
                <span className="text-xs text-gray-500 dark:text-gray-400">Out of 4.00</span>
              </div>
            </div>

            <div className="bg-white dark:bg-gray-800 p-5 rounded-2xl border border-gray-200/80 dark:border-gray-700/80 shadow-xs">
              <span className="text-xs font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider block mb-1">
                Exams Passed
              </span>
              <div className="flex items-baseline justify-between">
                <h3 className="text-2xl font-bold text-gray-800 dark:text-white/90">
                  {stats?.passed_exams || 0} / {stats?.completed_exams_count || 0}
                </h3>
                <span className="text-xs text-gray-500 dark:text-gray-400">Passed</span>
              </div>
            </div>
          </div>

          {/* Academic Performance Chart & Quick Summary */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 bg-white dark:bg-gray-800 p-6 rounded-2xl border border-gray-200/80 dark:border-gray-700/80 shadow-xs">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-base font-bold text-gray-800 dark:text-white/90">
                    Subject Score Distribution
                  </h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Exam score percentage breakdown across registered courses
                  </p>
                </div>
              </div>
              <PerformanceChart data={stats?.subject_performance || []} />
            </div>

            {/* Recent Results Pill List */}
            <div className="bg-white dark:bg-gray-800 p-6 rounded-2xl border border-gray-200/80 dark:border-gray-700/80 shadow-xs flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-base font-bold text-gray-800 dark:text-white/90">
                    Latest Results
                  </h3>
                  <Link to="/student/results" className="text-xs font-semibold text-brand-500 hover:text-brand-600">
                    View All
                  </Link>
                </div>

                <div className="space-y-3">
                  {stats?.recent_results && stats.recent_results.length > 0 ? (
                    stats.recent_results.map((res) => (
                      <div
                        key={res.id}
                        className="p-3.5 rounded-xl bg-gray-50 dark:bg-gray-700/50 flex items-center justify-between"
                      >
                        <div>
                          <span className="text-xs font-bold text-brand-500 block">
                            {res.exam?.course?.code}
                          </span>
                          <span className="text-sm font-semibold text-gray-800 dark:text-gray-100 line-clamp-1">
                            {res.exam?.title}
                          </span>
                          <span className="text-xs text-gray-500 dark:text-gray-400">Score: {res.obtained_marks}/{res.total_marks}</span>
                        </div>
                        <GradeBadge grade={res.grade} status={res.status} />
                      </div>
                    ))
                  ) : (
                    <div className="text-center py-6 text-xs text-gray-500 dark:text-gray-400">
                      No published results yet.
                    </div>
                  )}
                </div>
              </div>

              <div className="pt-4 border-t border-gray-100 dark:border-gray-700 mt-4">
                <Link
                  to="/student/exams"
                  className="w-full inline-flex items-center justify-center py-2.5 px-4 bg-brand-500 hover:bg-brand-600 text-white text-xs font-bold rounded-xl transition"
                >
                  ⚡ Check Available Examinations
                </Link>
              </div>
            </div>
          </div>

          {/* Upcoming Examinations Table */}
          <div className="bg-white dark:bg-gray-800 p-6 rounded-2xl border border-gray-200/80 dark:border-gray-700/80 shadow-xs">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-base font-bold text-gray-800 dark:text-white/90">
                  Upcoming & Active Examinations
                </h3>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Scheduled tests and online exams for your department
                </p>
              </div>
              <Link to="/student/exams" className="text-xs font-semibold text-brand-500 hover:text-brand-600">
                Browse All →
              </Link>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-start text-sm text-gray-600 dark:text-gray-300">
                <thead className="bg-gray-50 dark:bg-gray-700/50 text-xs uppercase font-semibold text-gray-400">
                  <tr>
                    <th className="py-3 px-4 rounded-s-lg">Exam Title</th>
                    <th className="py-3 px-4">Course</th>
                    <th className="py-3 px-4">Duration</th>
                    <th className="py-3 px-4">Total Marks</th>
                    <th className="py-3 px-4 rounded-e-lg text-end">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                  {stats?.upcoming_exams && stats.upcoming_exams.length > 0 ? (
                    stats.upcoming_exams.map((exam) => (
                      <tr key={exam.id} className="hover:bg-gray-50/50 dark:hover:bg-gray-700/30">
                        <td className="py-3.5 px-4 font-bold text-gray-800 dark:text-gray-100">
                          {exam.title}
                        </td>
                        <td className="py-3.5 px-4">
                          <span className="font-semibold text-brand-500">{exam.course?.code}</span>
                        </td>
                        <td className="py-3.5 px-4">{exam.duration_minutes} Minutes</td>
                        <td className="py-3.5 px-4 font-semibold">{exam.total_marks} Marks</td>
                        <td className="py-3.5 px-4 text-end">
                          <Link
                            to={`/student/exams/${exam.id}/attempt`}
                            className="inline-flex items-center px-4 py-1.5 bg-brand-500 hover:bg-brand-600 text-white rounded-lg text-xs font-bold transition shadow-xs"
                          >
                            Take Exam →
                          </Link>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={5} className="py-8 text-center text-gray-400">
                        No upcoming exams at this moment.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
