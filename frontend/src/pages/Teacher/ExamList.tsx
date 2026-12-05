import { useTranslation } from 'react-i18next';
import Pagination from '@/components/common/Pagination';
import { usePagination } from '@/hooks/usePagination';
import LoadError from '@/components/common/LoadError';
import { useFeedback } from '@/hooks/useFeedback';
import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import PageMeta from '@/components/common/PageMeta';
import PageBreadCrumb from '@/components/common/PageBreadCrumb';
import Button from '@/components/ui/button/Button';
import Input from '@/components/form/input/InputField';
import { examService } from '@/services/exam.service';
import type { Exam } from '@/types/exam.types';
import StatusBadge from '@/components/exam/StatusBadge';

export default function ExamList() {
  const { t } = useTranslation();
  const { notify, confirm, feedback, } = useFeedback();
  const [busy, setBusy] = useState<number | null>(null);
  const [exams, setExams] = useState<Exam[]>([]);
  const [loadError, setLoadError] = useState(false);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const fetchExams = () => {
    setLoading(true);
    examService.getAll({ my_exams: 1 })
      .then((data) => setExams(data))
      .catch(() => setLoadError(true))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchExams();
  }, []);

  const handlePublish = async (id: number) => {
    if (busy !== null) return;
    setBusy(id);
    try {
      await examService.publish(id);
      fetchExams();
    } catch (err: any) {
      notify(err.response?.data?.message || 'Error publishing exam');
    } finally { setBusy(null); }
  };

  const handleUnpublish = async (id: number) => {
    if (busy !== null) return;
    setBusy(id);
    try {
      await examService.unpublish(id);
      fetchExams();
    } catch (err: any) {
      notify(err.response?.data?.message || 'Error moving exam to draft');
    } finally { setBusy(null); }
  };

  const handleDelete = async (id: number) => {
    if (busy !== null) return;
    if (!(await confirm('Are you sure you want to delete this exam and all its questions/submissions?'))) return;
    setBusy(id);
    try {
      await examService.delete(id);
      fetchExams();
    } catch (err: any) {
      notify(err.response?.data?.message || 'Error deleting exam');
    } finally { setBusy(null); }
  };

  const filteredExams = exams.filter((e) =>
    e.title.toLowerCase().includes(search.trim().toLowerCase()) ||
    (e.course?.code || '').toLowerCase().includes(search.trim().toLowerCase())
  );

  const pagination = usePagination(filteredExams, search);

  if (loadError) return <LoadError />;

  return (
    <>
      <PageMeta
        title="Examinations | Teacher SUEMS"
        description="View, schedule, and manage university examinations and questions"
      />
      <PageBreadCrumb pageTitle="My Examinations" />
      {feedback}

      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white dark:bg-gray-800 p-5 rounded-2xl border border-gray-200/80 dark:border-gray-700/80 shadow-xs">
          <div className="max-w-md w-full">
            <Input
              aria-label={t("upgrade.search")}
              type="text"
              placeholder="Search exams by title or course code..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <Link to="/teacher/exams/create">
            <Button size="sm">+ Schedule New Exam</Button>
          </Link>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200/80 dark:border-gray-700/80 shadow-xs overflow-hidden">
          {loading ? (
            <div className="p-12 text-center">
              <div className="w-8 h-8 border-4 border-brand-500 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
              <span className="text-sm text-gray-400">Loading examinations...</span>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-start text-sm text-gray-600 dark:text-gray-300">
                  <thead className="bg-gray-50/80 dark:bg-gray-900/40 border-b border-gray-100 dark:border-gray-700/80 text-xs uppercase tracking-wider font-semibold text-gray-500 dark:text-gray-400">
                    <tr>
                      <th className="py-3.5 px-6 whitespace-nowrap">Exam Title & Course</th>
                      <th className="py-3.5 px-6 whitespace-nowrap">Type & Schedule</th>
                      <th className="py-3.5 px-6 text-center whitespace-nowrap">Marks & Time</th>
                      <th className="py-3.5 px-6 text-center whitespace-nowrap">Questions</th>
                      <th className="py-3.5 px-6 whitespace-nowrap">Status</th>
                      <th className="py-3.5 px-6 text-end whitespace-nowrap">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-700/70">
                    {filteredExams.length > 0 ? (
                      pagination.items.map((exam) => (
                        <tr key={exam.id} className="hover:bg-gray-50/70 dark:hover:bg-gray-700/30 transition-colors">
                        <td className="py-4 px-6">
                          <span className="font-bold text-gray-800 dark:text-gray-100 block text-base">
                            {exam.title}
                          </span>
                          <span className="text-xs font-semibold text-brand-500">
                            {exam.course?.code} — {exam.course?.name}
                          </span>
                        </td>
                        <td className="py-4 px-6">
                          <span className="capitalize font-semibold text-gray-700 dark:text-gray-200 block">
                            {exam.type}
                          </span>
                          <span className="text-xs text-gray-500 dark:text-gray-400">
                            {new Date(exam.scheduled_at).toLocaleString(undefined, {
                              month: 'short',
                              day: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                        </td>
                        <td className="py-4 px-6 text-center">
                          <span className="font-semibold text-gray-800 dark:text-gray-100 block">
                            {exam.total_marks} Marks
                          </span>
                          <span className="text-xs text-gray-500 dark:text-gray-400">{exam.duration_minutes} mins</span>
                        </td>
                        <td className="py-4 px-6 text-center font-bold text-brand-600 dark:text-brand-400">
                          {exam.questions_count || 0}
                        </td>
                        <td className="py-4 px-6">
                          <StatusBadge status={exam.status} />
                        </td>
                        <td className="py-4 px-6 text-end min-w-48">
                          <Link
                            to={`/teacher/exams/${exam.id}/questions`}
                            className="text-xs font-semibold text-brand-500 hover:text-brand-600 px-2.5 py-1.5 bg-brand-50 dark:bg-brand-500/10 rounded-md"
                          >
                            Questions
                          </Link>

                          <details className="mt-2 text-start"><summary className="cursor-pointer rounded-lg px-3 py-2 text-sm font-medium text-gray-600 dark:text-gray-300">{t('upgrade.more')}</summary><div className="mt-2 flex flex-col items-start gap-3 rounded-xl border border-gray-200 p-3 dark:border-gray-700">
                          {exam.status === 'draft' ? (
                            <button
                              disabled={busy !== null}
                              onClick={() => handlePublish(exam.id)}
                              className="text-xs font-semibold text-success-600 hover:text-success-700 px-2.5 py-1.5 bg-success-50 dark:bg-success-500/10 rounded-md"
                            >
                              Publish
                            </button>
                          ) : exam.status === 'published' ? (
                            <button
                              disabled={busy !== null}
                              onClick={() => handleUnpublish(exam.id)}
                              className="text-xs font-semibold text-warning-600 hover:text-warning-700 px-2.5 py-1.5 bg-warning-50 dark:bg-warning-500/10 rounded-md"
                            >
                              Unpublish
                            </button>
                          ) : null}

                          <Link
                            to={`/teacher/exams/${exam.id}/evaluate`}
                            className="text-xs font-semibold text-purple-600 dark:text-purple-400 hover:text-purple-700 px-2.5 py-1.5 bg-purple-50 dark:bg-purple-500/10 rounded-md"
                          >
                            Submissions ({exam.attempts_count || 0})
                          </Link>

                          <Link
                            to={`/teacher/exams/${exam.id}/results`}
                            className="text-xs font-semibold text-teal-600 dark:text-teal-400 hover:text-teal-700 px-2.5 py-1.5 bg-teal-50 dark:bg-teal-500/10 rounded-md"
                          >
                            Results
                          </Link>

                          <button
                            disabled={busy !== null}
                              onClick={() => handleDelete(exam.id)}
                            className="text-xs font-semibold text-error-500 hover:text-error-600 px-2.5 py-1.5 bg-error-50 dark:bg-error-500/10 rounded-md"
                          >
                            Delete
                          </button>
                          </div></details>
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
            {pagination.total > 0 && <Pagination {...pagination} />}
            </>
          )}
        </div>
      </div>
    </>
  );
}
