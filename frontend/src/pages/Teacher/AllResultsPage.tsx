import LoadError from '@/components/common/LoadError';
import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import PageMeta from '@/components/common/PageMeta';
import PageBreadCrumb from '@/components/common/PageBreadCrumb';
import Button from '@/components/ui/button/Button';
import StatusBadge from '@/components/exam/StatusBadge';
import { examService } from '@/services/exam.service';
import type { Exam } from '@/types/exam.types';

export default function AllResultsPage() {
  const [exams, setExams] = useState<Exam[]>([]);
  const [loadError, setLoadError] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    examService.getAll()
      .then((data) => setExams(data))
      .catch(() => setLoadError(true))
      .finally(() => setLoading(false));
  }, []);

  if (loadError) return <LoadError />;

  return (
    <>
      <PageMeta
        title="Examination Results & Publication Center | University Exam System"
        description="Centralized academic result publication and performance analytics center"
      />
      <PageBreadCrumb pageTitle="Results & Publication Center" />

      <div className="space-y-6">
        <div className="bg-white dark:bg-gray-800 p-6 rounded-3xl border border-gray-200/80 dark:border-gray-700/80 shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-gray-800 dark:text-white/90">
              Examination Results Management
            </h2>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              Review examinee grading, class rank sheets, and publish official grades for students
            </p>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-3xl border border-gray-200/80 dark:border-gray-700/80 shadow-xs overflow-hidden">
          {loading ? (
            <div className="p-12 text-center">
              <div className="w-8 h-8 border-4 border-brand-500 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
              <span className="text-sm text-gray-400">Loading examinations...</span>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-start text-sm text-gray-600 dark:text-gray-300">
                <thead className="bg-gray-50 dark:bg-gray-700/50 text-xs uppercase font-semibold text-gray-400">
                  <tr>
                    <th className="py-3.5 px-6">Examination Title</th>
                    <th className="py-3.5 px-6">Course & Department</th>
                    <th className="py-3.5 px-6 text-center">Total Marks</th>
                    <th className="py-3.5 px-6 text-center">Examinees</th>
                    <th className="py-3.5 px-6">Exam Status</th>
                    <th className="py-3.5 px-6 text-end">Results Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                  {exams.length > 0 ? (
                    exams.map((exam) => (
                      <tr key={exam.id} className="hover:bg-gray-50/50 dark:hover:bg-gray-700/30">
                        <td className="py-4 px-6">
                          <span className="font-bold text-gray-800 dark:text-white block text-base">
                            {exam.title}
                          </span>
                          <span className="text-xs text-gray-500 dark:text-gray-400 capitalize">
                            {exam.type} Exam • {exam.duration_minutes} mins
                          </span>
                        </td>
                        <td className="py-4 px-6">
                          <span className="font-semibold text-brand-600 dark:text-brand-400 block">
                            {exam.course?.code} — {exam.course?.name}
                          </span>
                          <span className="text-xs text-gray-500 dark:text-gray-400">
                            {exam.course?.department?.name || ''}
                          </span>
                        </td>
                        <td className="py-4 px-6 text-center font-bold text-gray-800 dark:text-white">
                          {exam.total_marks}
                        </td>
                        <td className="py-4 px-6 text-center font-bold text-brand-600 dark:text-brand-400">
                          {exam.attempts_count || 0}
                        </td>
                        <td className="py-4 px-6">
                          <StatusBadge status={exam.status} />
                        </td>
                        <td className="py-4 px-6 text-end space-x-2">
                          <Link to={`/teacher/exams/${exam.id}/results`}>
                            <Button size="sm" className="bg-brand-500 hover:bg-brand-600 text-white font-semibold">
                              📊 Results & Grade Sheet
                            </Button>
                          </Link>
                          <Link to={`/teacher/exams/${exam.id}/evaluate`}>
                            <Button variant="outline" size="sm">
                              Evaluate
                            </Button>
                          </Link>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-gray-400">
                        No examinations found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
