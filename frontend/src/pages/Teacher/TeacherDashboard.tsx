import LoadError from '@/components/common/LoadError';
import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import PageMeta from '@/components/common/PageMeta';
import PageBreadCrumb from '@/components/common/PageBreadCrumb';
import Button from '@/components/ui/button/Button';
import { dashboardService } from '@/services/dashboard.service';
import type { DashboardStats } from '@/types/exam.types';
import StatusBadge from '@/components/exam/StatusBadge';

export default function TeacherDashboard() {
  const [stats, setStats] = useState<DashboardStats['teacher'] | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    dashboardService.getTeacherStats()
      .then((data) => setStats(data))
      .catch(() => setLoadError(true))
      .finally(() => setLoading(false));
  }, []);

  if (loadError) return <LoadError />;

  return (
    <>
      <PageMeta
        title="Teacher Dashboard | Smart University Exam System"
        description="Faculty portal for examination management, automated grading, and question banks"
      />
      <PageBreadCrumb pageTitle="Faculty Dashboard" />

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
                My Exams
              </span>
              <div className="flex items-baseline justify-between">
                <h3 className="text-2xl font-bold text-gray-800 dark:text-white/90">
                  {stats?.total_exams || 0}
                </h3>
                <Link to="/teacher/exams" className="text-xs font-semibold text-brand-500 hover:text-brand-600">
                  Manage →
                </Link>
              </div>
            </div>

            <div className="bg-white dark:bg-gray-800 p-5 rounded-2xl border border-gray-200/80 dark:border-gray-700/80 shadow-xs">
              <span className="text-xs font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider block mb-1">
                Active / Published
              </span>
              <div className="flex items-baseline justify-between">
                <h3 className="text-2xl font-bold text-success-600 dark:text-success-400">
                  {stats?.active_exams || 0}
                </h3>
                <span className="text-xs text-gray-500 dark:text-gray-400">Live Exams</span>
              </div>
            </div>

            <div className="bg-white dark:bg-gray-800 p-5 rounded-2xl border border-gray-200/80 dark:border-gray-700/80 shadow-xs">
              <span className="text-xs font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider block mb-1">
                Students Participated
              </span>
              <div className="flex items-baseline justify-between">
                <h3 className="text-2xl font-bold text-gray-800 dark:text-white/90">
                  {stats?.total_students_participated || 0}
                </h3>
                <span className="text-xs text-gray-500 dark:text-gray-400">Examinees</span>
              </div>
            </div>

            <div className="bg-white dark:bg-gray-800 p-5 rounded-2xl border border-gray-200/80 dark:border-gray-700/80 shadow-xs">
              <span className="text-xs font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider block mb-1">
                Avg Class Performance
              </span>
              <div className="flex items-baseline justify-between">
                <h3 className="text-2xl font-bold text-brand-600 dark:text-brand-400">
                  {stats?.average_marks || 0}%
                </h3>
                <span className="text-xs text-gray-500 dark:text-gray-400">Highest: {stats?.highest_marks || 0}</span>
              </div>
            </div>
          </div>

          {/* Pending written evaluations notification */}
          {stats?.pending_evaluations && stats.pending_evaluations > 0 ? (
            <div className="p-4 rounded-2xl bg-warning-50 dark:bg-warning-500/10 border border-warning-200 dark:border-warning-500/20 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="text-2xl">📝</span>
                <div>
                  <h4 className="font-bold text-warning-800 dark:text-warning-300 text-sm">
                    {stats.pending_evaluations} Written Answer Attempt(s) Pending Review
                  </h4>
                  <p className="text-xs text-warning-700 dark:text-warning-400">
                    Students have submitted answers that require manual scoring for written sections.
                  </p>
                </div>
              </div>
              <Link
                to="/teacher/exams"
                className="px-4 py-2 bg-warning-500 text-white rounded-xl text-xs font-bold hover:bg-warning-600 transition"
              >
                Review Now →
              </Link>
            </div>
          ) : null}

          {/* Quick Actions & Recent Exams */}
          <div className="bg-white dark:bg-gray-800 p-6 rounded-2xl border border-gray-200/80 dark:border-gray-700/80 shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
              <div>
                <h3 className="text-base font-bold text-gray-800 dark:text-white/90">
                  Recent Examinations
                </h3>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Manage questions, monitor student attempts, and publish results
                </p>
              </div>
              <Link to="/teacher/exams/create">
                <Button size="sm">+ Create New Exam</Button>
              </Link>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-start text-sm text-gray-600 dark:text-gray-300">
                <thead className="bg-gray-50 dark:bg-gray-700/50 text-xs uppercase font-semibold text-gray-400">
                  <tr>
                    <th className="py-3 px-4 rounded-s-lg">Exam Title</th>
                    <th className="py-3 px-4">Course</th>
                    <th className="py-3 px-4 text-center">Questions</th>
                    <th className="py-3 px-4 text-center">Submissions</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 rounded-e-lg text-end">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                  {stats?.recent_exams && stats.recent_exams.length > 0 ? (
                    stats.recent_exams.map((exam) => (
                      <tr key={exam.id} className="hover:bg-gray-50/50 dark:hover:bg-gray-700/30">
                        <td className="py-3.5 px-4 font-semibold text-gray-800 dark:text-gray-100">
                          {exam.title}
                        </td>
                        <td className="py-3.5 px-4">
                          <span className="font-semibold text-brand-500 block">{exam.course?.code}</span>
                          <span className="text-xs text-gray-500 dark:text-gray-400">{exam.course?.name}</span>
                        </td>
                        <td className="py-3.5 px-4 text-center font-semibold">
                          {exam.questions_count || 0}
                        </td>
                        <td className="py-3.5 px-4 text-center font-semibold">
                          {exam.attempts_count || 0}
                        </td>
                        <td className="py-3.5 px-4">
                          <StatusBadge status={exam.status} />
                        </td>
                        <td className="py-3.5 px-4 text-end space-x-2">
                          <Link
                            to={`/teacher/exams/${exam.id}/questions`}
                            className="text-xs font-semibold text-brand-500 hover:text-brand-600 px-2.5 py-1.5 bg-brand-50 dark:bg-brand-500/10 rounded-md"
                          >
                            Questions
                          </Link>
                          <Link
                            to={`/teacher/exams/${exam.id}/evaluate`}
                            className="text-xs font-semibold text-success-600 hover:text-success-700 px-2.5 py-1.5 bg-success-50 dark:bg-success-500/10 rounded-md"
                          >
                            Results
                          </Link>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-gray-400">
                        No exams created yet. Click '+ Create New Exam' to get started!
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
