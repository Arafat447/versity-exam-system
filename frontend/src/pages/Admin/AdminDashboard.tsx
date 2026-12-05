import LoadError from '@/components/common/LoadError';
import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import PageMeta from '@/components/common/PageMeta';
import PageBreadCrumb from '@/components/common/PageBreadCrumb';
import { dashboardService } from '@/services/dashboard.service';
import type { DashboardStats } from '@/types/exam.types';
import Chart from 'react-apexcharts';
import type { ApexOptions } from 'apexcharts';
import StatusBadge from '@/components/exam/StatusBadge';

export default function AdminDashboard() {
  const [stats, setStats] = useState<DashboardStats['admin'] | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    dashboardService.getAdminStats()
      .then((data) => setStats(data))
      .catch(() => setLoadError(true))
      .finally(() => setLoading(false));
  }, []);

  const chartCategories: string[] = stats?.department_stats?.map((d) => d.code || d.name) || [];
  const studentSeries = stats?.department_stats?.map((d) => d.students) || [];
  const courseSeries = stats?.department_stats?.map((d) => d.courses) || [];

  const chartOptions: ApexOptions = {
    chart: {
      type: 'bar',
      toolbar: { show: false },
      fontFamily: 'Outfit, sans-serif',
    },
    plotOptions: {
      bar: {
        horizontal: false,
        columnWidth: '45%',
        borderRadius: 6,
      },
    },
    dataLabels: { enabled: false },
    stroke: { show: true, width: 2, colors: ['transparent'] },
    xaxis: {
      categories: chartCategories,
      axisBorder: { show: false },
      axisTicks: { show: false },
      labels: { style: { colors: '#667085', fontSize: '12px' } },
    },
    yaxis: {
      labels: { style: { colors: '#667085' } },
    },
    colors: ['#465fff', '#12b76a'],
    grid: { borderColor: '#f2f4f7', strokeDashArray: 4 },
    tooltip: {
      y: { formatter: (val) => `${val}` },
    },
    legend: {
      position: 'top',
      horizontalAlign: 'right',
      labels: { colors: '#667085' },
    },
  };

  const chartSeries = [
    { name: 'Students', data: studentSeries },
    { name: 'Courses', data: courseSeries },
  ];

  if (loadError) return <LoadError />;

  return (
    <>
      <PageMeta
        title="Admin Overview | University Exam System"
        description="Admin dashboard overview and university examination metrics"
      />
      <PageBreadCrumb pageTitle="Admin Dashboard" />

      {loading ? (
        <div className="flex items-center justify-center p-12">
          <div className="w-8 h-8 border-4 border-brand-500 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : (
        <div className="space-y-6">
          {/* Top Metric Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            <div className="bg-white dark:bg-gray-800 p-5 rounded-2xl border border-gray-200/80 dark:border-gray-700/80 shadow-xs">
              <span className="text-xs font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider block mb-1">
                Students
              </span>
              <div className="flex items-baseline justify-between">
                <h3 className="text-2xl font-bold text-gray-800 dark:text-white/90">
                  {stats?.total_students || 0}
                </h3>
                <Link to="/admin/students" className="text-xs font-semibold text-brand-500 hover:text-brand-600">
                  View →
                </Link>
              </div>
            </div>

            <div className="bg-white dark:bg-gray-800 p-5 rounded-2xl border border-gray-200/80 dark:border-gray-700/80 shadow-xs">
              <span className="text-xs font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider block mb-1">
                Faculty
              </span>
              <div className="flex items-baseline justify-between">
                <h3 className="text-2xl font-bold text-gray-800 dark:text-white/90">
                  {stats?.total_teachers || 0}
                </h3>
                <Link to="/admin/teachers" className="text-xs font-semibold text-brand-500 hover:text-brand-600">
                  View →
                </Link>
              </div>
            </div>

            <div className="bg-white dark:bg-gray-800 p-5 rounded-2xl border border-gray-200/80 dark:border-gray-700/80 shadow-xs">
              <span className="text-xs font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider block mb-1">
                Departments
              </span>
              <div className="flex items-baseline justify-between">
                <h3 className="text-2xl font-bold text-gray-800 dark:text-white/90">
                  {stats?.total_departments || 0}
                </h3>
                <Link to="/admin/departments" className="text-xs font-semibold text-brand-500 hover:text-brand-600">
                  View →
                </Link>
              </div>
            </div>

            <div className="bg-white dark:bg-gray-800 p-5 rounded-2xl border border-gray-200/80 dark:border-gray-700/80 shadow-xs">
              <span className="text-xs font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider block mb-1">
                Courses
              </span>
              <div className="flex items-baseline justify-between">
                <h3 className="text-2xl font-bold text-gray-800 dark:text-white/90">
                  {stats?.total_courses || 0}
                </h3>
                <Link to="/admin/courses" className="text-xs font-semibold text-brand-500 hover:text-brand-600">
                  View →
                </Link>
              </div>
            </div>

            <div className="bg-white dark:bg-gray-800 p-5 rounded-2xl border border-gray-200/80 dark:border-gray-700/80 shadow-xs">
              <span className="text-xs font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider block mb-1">
                Total Exams
              </span>
              <div className="flex items-baseline justify-between">
                <h3 className="text-2xl font-bold text-brand-600 dark:text-brand-400">
                  {stats?.total_exams || 0}
                </h3>
                <span className="text-xs text-gray-500 dark:text-gray-400">Recorded</span>
              </div>
            </div>
          </div>

          {/* Department Analytics Chart */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 bg-white dark:bg-gray-800 p-6 rounded-2xl border border-gray-200/80 dark:border-gray-700/80 shadow-xs">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-base font-bold text-gray-800 dark:text-white/90">
                    Department Distribution
                  </h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Enrolled students and offered courses per department
                  </p>
                </div>
              </div>
              <Chart options={chartOptions} series={chartSeries} type="bar" height={280} />
            </div>

            {/* Quick Actions */}
            <div className="bg-white dark:bg-gray-800 p-6 rounded-2xl border border-gray-200/80 dark:border-gray-700/80 shadow-xs flex flex-col justify-between">
              <div>
                <h3 className="text-base font-bold text-gray-800 dark:text-white/90 mb-4">
                  Quick Administration
                </h3>
                <div className="space-y-3">
                  <Link
                    to="/admin/departments"
                    className="flex items-center justify-between p-3 rounded-xl bg-gray-50 dark:bg-gray-700/50 hover:bg-brand-50 hover:text-brand-600 dark:hover:bg-brand-500/10 transition text-sm font-medium text-gray-700 dark:text-gray-200"
                  >
                    <span>🏢 Manage Departments</span>
                    <span>→</span>
                  </Link>
                  <Link
                    to="/admin/teachers"
                    className="flex items-center justify-between p-3 rounded-xl bg-gray-50 dark:bg-gray-700/50 hover:bg-brand-50 hover:text-brand-600 dark:hover:bg-brand-500/10 transition text-sm font-medium text-gray-700 dark:text-gray-200"
                  >
                    <span>👨‍🏫 Faculty & Teachers</span>
                    <span>→</span>
                  </Link>
                  <Link
                    to="/admin/students"
                    className="flex items-center justify-between p-3 rounded-xl bg-gray-50 dark:bg-gray-700/50 hover:bg-brand-50 hover:text-brand-600 dark:hover:bg-brand-500/10 transition text-sm font-medium text-gray-700 dark:text-gray-200"
                  >
                    <span>🎓 Student Records</span>
                    <span>→</span>
                  </Link>
                  <Link
                    to="/admin/courses"
                    className="flex items-center justify-between p-3 rounded-xl bg-gray-50 dark:bg-gray-700/50 hover:bg-brand-50 hover:text-brand-600 dark:hover:bg-brand-500/10 transition text-sm font-medium text-gray-700 dark:text-gray-200"
                  >
                    <span>📚 Academic Courses</span>
                    <span>→</span>
                  </Link>
                </div>
              </div>

              <div className="pt-4 border-t border-gray-100 dark:border-gray-700 mt-4">
                <div className="p-3 bg-brand-50 dark:bg-brand-500/10 rounded-xl text-xs text-brand-700 dark:text-brand-300">
                  ⚡ <strong>University Exam System active</strong>. Database fully synchronized with automatic evaluation engine.
                </div>
              </div>
            </div>
          </div>

          {/* Recent Examinations */}
          <div className="bg-white dark:bg-gray-800 p-6 rounded-2xl border border-gray-200/80 dark:border-gray-700/80 shadow-xs">
            <h3 className="text-base font-bold text-gray-800 dark:text-white/90 mb-4">
              Recently Scheduled Examinations
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-start text-sm text-gray-600 dark:text-gray-300">
                <thead className="bg-gray-50 dark:bg-gray-700/50 text-xs uppercase font-semibold text-gray-400">
                  <tr>
                    <th className="py-3 px-4 rounded-s-lg">Exam Title</th>
                    <th className="py-3 px-4">Course</th>
                    <th className="py-3 px-4">Duration</th>
                    <th className="py-3 px-4">Total Marks</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 rounded-e-lg text-end">Scheduled</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                  {stats?.recent_exams && stats.recent_exams.length > 0 ? (
                    stats.recent_exams.map((exam) => (
                      <tr key={exam.id} className="hover:bg-gray-50/50 dark:hover:bg-gray-700/30">
                        <td className="py-3 px-4 font-semibold text-gray-800 dark:text-gray-100">
                          {exam.title}
                        </td>
                        <td className="py-3 px-4">{exam.course?.code} - {exam.course?.name}</td>
                        <td className="py-3 px-4">{exam.duration_minutes} mins</td>
                        <td className="py-3 px-4">{exam.total_marks}</td>
                        <td className="py-3 px-4"><StatusBadge status={exam.status} /></td>
                        <td className="py-3 px-4 text-end text-xs text-gray-500 dark:text-gray-400">
                          {new Date(exam.scheduled_at).toLocaleDateString()}
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={6} className="py-6 text-center text-gray-400">
                        No examinations created yet.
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
