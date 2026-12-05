import { useTranslation } from 'react-i18next';
import { useFeedback } from '@/hooks/useFeedback';
import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router';
import PageMeta from '@/components/common/PageMeta';
import PageBreadCrumb from '@/components/common/PageBreadCrumb';
import Button from '@/components/ui/button/Button';
import GradeBadge from '@/components/exam/GradeBadge';
import StatusBadge from '@/components/exam/StatusBadge';
import { examService } from '@/services/exam.service';
import { resultService } from '@/services/result.service';
import type { Exam, Result } from '@/types/exam.types';

export default function ExamResultsPage() {
  const { t } = useTranslation();
  const { confirm, feedback, } = useFeedback();
  const { id } = useParams<{ id: string }>();
  const [exam, setExam] = useState<Exam | null>(null);
  const [results, setResults] = useState<Result[]>([]);
  const [loading, setLoading] = useState(true);
  const [publishing, setPublishing] = useState(false);
  const [actionSuccess, setActionSuccess] = useState('');
  const [actionError, setActionError] = useState('');

  const loadExamAndResults = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const [examData, resultsData] = await Promise.all([
        examService.getById(Number(id)),
        resultService.getExamResults(Number(id)),
      ]);
      setExam(examData);
      setResults(resultsData);
    } catch (err: any) {
      console.error(err);
      setActionError(err.response?.data?.message || 'Failed to load exam results.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadExamAndResults();
  }, [id]);

  const handlePublish = async () => {
    if (!id || publishing) return;
    if (!(await confirm(t('upgrade.publishPrompt', { title: exam?.title, count: results.length })))) return;
    setActionSuccess('');
    setActionError('');
    setPublishing(true);

    try {
      await resultService.publishExamResults(Number(id));
      setActionSuccess(`Exam results successfully published! Students can now access their grades.`);
      loadExamAndResults();
    } catch (err: any) {
      setActionError(err.response?.data?.message || 'Failed to publish results.');
    } finally {
      setPublishing(false);
    }
  };

  const handleUnpublish = async () => {
    if (!id) return;
    if (!(await confirm('Unpublish results? Students will temporarily not see their official grades.'))) return;

    setActionSuccess('');
    setActionError('');
    setPublishing(true);

    try {
      await resultService.unpublishExamResults(Number(id));
      setActionSuccess(`Results unpublished successfully.`);
      loadExamAndResults();
    } catch (err: any) {
      setActionError(err.response?.data?.message || 'Failed to unpublish results.');
    } finally {
      setPublishing(false);
    }
  };

  const isPublished = results.some((r) => !!r.published_at);
  const totalStudents = results.length;
  const passedStudents = results.filter((r) => r.status === 'pass').length;
  const passRate = totalStudents > 0 ? Math.round((passedStudents / totalStudents) * 100) : 0;
  const highestMarks = totalStudents > 0 ? Math.max(...results.map((r) => r.obtained_marks)) : 0;
  const avgMarks =
    totalStudents > 0
      ? (results.reduce((acc, curr) => acc + curr.obtained_marks, 0) / totalStudents).toFixed(1)
      : '0.0';

  return (
    <>
      <PageMeta
        title={`Results & Publication: ${exam?.title || 'Exam'} | University Exam System`}
        description="Review student rankings, grade analytics, and manage result publication."
      />
      <PageBreadCrumb pageTitle="Exam Results & Publication" />
      {feedback}

      <div className="space-y-6">
        {/* Header Bar */}
        <div className="bg-white dark:bg-gray-800 p-6 rounded-3xl border border-gray-200/80 dark:border-gray-700/80 shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="text-xs font-bold text-brand-500 uppercase">
                {exam?.course?.code} — {exam?.course?.name}
              </span>
              <span className="text-gray-300">•</span>
              <span className="text-xs text-gray-500 dark:text-gray-400 capitalize">
                {exam?.type} Examination
              </span>
            </div>
            <h2 className="text-2xl font-bold text-gray-800 dark:text-white/90">
              {exam?.title}
            </h2>
            <span className="text-xs text-gray-500 dark:text-gray-400">
              Total Marks: {exam?.total_marks} • Pass Marks: {exam?.pass_marks}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Link to={`/teacher/exams/${id}/evaluate`}>
              <Button variant="outline" size="sm">
                📝 Evaluation Studio
              </Button>
            </Link>

            {isPublished ? (
              <Button
                variant="outline"
                size="sm"
                className="text-warning-600 border-warning-200 hover:bg-warning-50 dark:hover:bg-warning-500/10"
                onClick={handleUnpublish}
                disabled={publishing}
              >
                {publishing ? 'Processing...' : '🔒 Unpublish Results'}
              </Button>
            ) : (
              <Button
                size="sm"
                className="bg-success-500 hover:bg-success-600 text-white font-semibold"
                onClick={handlePublish}
                disabled={publishing || totalStudents === 0}
              >
                {publishing ? 'Publishing...' : '📢 Publish Results'}
              </Button>
            )}
          </div>
        </div>

        {/* Notifications */}
        {actionSuccess && (
          <div className="p-4 rounded-2xl bg-success-50 text-success-700 dark:bg-success-500/10 dark:text-success-400 text-sm font-medium border border-success-200/60 dark:border-success-500/20 animate-in fade-in duration-200">
            ✓ {actionSuccess}
          </div>
        )}
        {actionError && (
          <div className="p-4 rounded-2xl bg-error-50 text-error-700 dark:bg-error-500/10 dark:text-error-400 text-sm font-medium border border-error-200/60 dark:border-error-500/20">
            ⚠️ {actionError}
          </div>
        )}

        {/* Publication Status Card */}
        <div
          className={`p-6 rounded-3xl border flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 ${
            isPublished
              ? 'bg-success-50/50 dark:bg-success-500/5 border-success-200 dark:border-success-500/20'
              : 'bg-warning-50/50 dark:bg-warning-500/5 border-warning-200 dark:border-warning-500/20'
          }`}
        >
          <div className="flex items-center gap-4">
            <div
              className={`w-12 h-12 rounded-2xl flex items-center justify-center text-xl font-bold ${
                isPublished
                  ? 'bg-success-100 dark:bg-success-500/20 text-success-600'
                  : 'bg-warning-100 dark:bg-warning-500/20 text-warning-600'
              }`}
            >
              {isPublished ? '📢' : '⏳'}
            </div>
            <div>
              <h3 className="font-bold text-gray-800 dark:text-white text-base">
                {isPublished ? 'Results are Publicly Published' : 'Results are Unpublished / Hidden'}
              </h3>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                {isPublished
                  ? 'Students can currently view their official scores, letter grades, and performance in their student portal.'
                  : 'Official results are currently hidden from student view. Click "Publish Results" when grading is finalized.'}
              </p>
            </div>
          </div>

          <div className="shrink-0">
            {isPublished ? (
              <span className="px-3 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider bg-success-500 text-white shadow-xs">
                Published Online
              </span>
            ) : (
              <span className="px-3 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider bg-warning-500 text-white shadow-xs">
                Pending Publication
              </span>
            )}
          </div>
        </div>

        {/* Analytic Metrics */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white dark:bg-gray-800 p-5 rounded-2xl border border-gray-200/80 dark:border-gray-700/80 shadow-xs">
            <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider block mb-1">
              Total Examinees
            </span>
            <h3 className="text-2xl font-bold text-gray-800 dark:text-white/90">
              {totalStudents}
            </h3>
          </div>

          <div className="bg-white dark:bg-gray-800 p-5 rounded-2xl border border-gray-200/80 dark:border-gray-700/80 shadow-xs">
            <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider block mb-1">
              Passing Rate
            </span>
            <h3 className="text-2xl font-bold text-success-600 dark:text-success-400">
              {passRate}%
            </h3>
            <span className="text-xs text-gray-500 dark:text-gray-400">{passedStudents} of {totalStudents} passed</span>
          </div>

          <div className="bg-white dark:bg-gray-800 p-5 rounded-2xl border border-gray-200/80 dark:border-gray-700/80 shadow-xs">
            <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider block mb-1">
              Class Average
            </span>
            <h3 className="text-2xl font-bold text-brand-600 dark:text-brand-400">
              {avgMarks} <span className="text-xs font-normal text-gray-400">/ {exam?.total_marks}</span>
            </h3>
          </div>

          <div className="bg-white dark:bg-gray-800 p-5 rounded-2xl border border-gray-200/80 dark:border-gray-700/80 shadow-xs">
            <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider block mb-1">
              Highest Score
            </span>
            <h3 className="text-2xl font-bold text-purple-600 dark:text-purple-400">
              {highestMarks} <span className="text-xs font-normal text-gray-400">/ {exam?.total_marks}</span>
            </h3>
          </div>
        </div>

        {/* Student Results Table */}
        <div className="bg-white dark:bg-gray-800 rounded-3xl border border-gray-200/80 dark:border-gray-700/80 shadow-xs overflow-hidden">
          <div className="p-6 border-b border-gray-100 dark:border-gray-700/80 flex items-center justify-between">
            <div>
              <h3 className="text-lg font-bold text-gray-800 dark:text-white">
                Class Grade Sheet & Rankings
              </h3>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                Students ranked by total marks obtained in this examination
              </p>
            </div>
            <span className="text-xs text-gray-500 dark:text-gray-400">
              {results.length} Recorded Submissions
            </span>
          </div>

          {loading ? (
            <div className="p-12 text-center">
              <div className="w-8 h-8 border-4 border-brand-500 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
              <span className="text-xs text-gray-500 dark:text-gray-400">Loading student results...</span>
            </div>
          ) : results.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-start text-sm text-gray-600 dark:text-gray-300">
                <thead className="bg-gray-50 dark:bg-gray-700/50 text-xs uppercase font-semibold text-gray-400">
                  <tr>
                    <th className="py-3.5 px-6">Rank</th>
                    <th className="py-3.5 px-6">Student Information</th>
                    <th className="py-3.5 px-6 text-center">Marks Obtained</th>
                    <th className="py-3.5 px-6 text-center">Percentage</th>
                    <th className="py-3.5 px-6 text-center">Letter Grade</th>
                    <th className="py-3.5 px-6 text-center">GPA</th>
                    <th className="py-3.5 px-6">Status</th>
                    <th className="py-3.5 px-6">Publication</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                  {results.map((res, index) => (
                    <tr key={res.id} className="hover:bg-gray-50/50 dark:hover:bg-gray-700/30">
                      <td className="py-4 px-6 font-bold text-gray-400">
                        #{index + 1}
                      </td>
                      <td className="py-4 px-6">
                        <span className="font-bold text-gray-800 dark:text-white block">
                          {res.student?.user?.name || 'Student'}
                        </span>
                        <span className="text-xs text-gray-500 dark:text-gray-400">
                          ID: {res.student?.student_id || 'N/A'} • {res.student?.department?.code || ''}
                        </span>
                      </td>
                      <td className="py-4 px-6 text-center">
                        <span className="font-bold text-gray-800 dark:text-white text-base">
                          {res.obtained_marks}
                        </span>
                        <span className="text-xs text-gray-500 dark:text-gray-400 block">/ {res.total_marks}</span>
                      </td>
                      <td className="py-4 px-6 text-center font-semibold text-gray-700 dark:text-gray-200">
                        {res.percentage}%
                      </td>
                      <td className="py-4 px-6 text-center">
                        <GradeBadge grade={res.grade} />
                      </td>
                      <td className="py-4 px-6 text-center font-bold text-gray-800 dark:text-white">
                        {res.grade_point.toFixed(2)}
                      </td>
                      <td className="py-4 px-6">
                        <StatusBadge status={res.status} />
                      </td>
                      <td className="py-4 px-6">
                        {res.published_at ? (
                          <span className="text-xs font-semibold text-success-600 dark:text-success-400 flex items-center gap-1">
                            ✓ Published
                          </span>
                        ) : (
                          <span className="text-xs font-semibold text-warning-600 dark:text-warning-400 flex items-center gap-1">
                            ⏳ Hidden
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="p-12 text-center text-gray-400 text-sm">
              No evaluated submissions found for this examination yet.
            </div>
          )}
        </div>
      </div>
    </>
  );
}
