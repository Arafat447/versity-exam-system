import { useTranslation } from 'react-i18next';
import LoadError from '@/components/common/LoadError';
import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router';
import PageMeta from '@/components/common/PageMeta';
import PageBreadCrumb from '@/components/common/PageBreadCrumb';
import Button from '@/components/ui/button/Button';
import { resultService } from '@/services/result.service';
import type { Result } from '@/types/exam.types';
import GradeBadge from '@/components/exam/GradeBadge';
import Badge from '@/components/ui/badge/Badge';

export default function ResultDetailPage() {
  const { t } = useTranslation();
  const { id } = useParams<{ id: string }>();
  const [result, setResult] = useState<Result | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    resultService.getResultById(Number(id))
      .then((data) => setResult(data))
      .catch(() => setLoadError(true))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    if (loadError) return <LoadError />;

  return (
      <div className="flex flex-col items-center justify-center min-h-[60vh]">
        <div className="w-10 h-10 border-4 border-brand-500 border-t-transparent rounded-full animate-spin mb-3" />
        <span className="text-sm text-gray-400">Loading result breakdown...</span>
      </div>
    );
  }

  if (!result) {
    return (
      <div className="p-12 text-center text-gray-400">
        Result not found or not published yet.
      </div>
    );
  }

  return (
    <>
      <PageMeta
        title={`Result: ${result.exam?.title || 'Exam'} | University Exam System`}
        description="Detailed examination result breakdown and question score analysis"
      />
      <PageBreadCrumb pageTitle="Detailed Result Breakdown" />
      <p className="mb-6 rounded-xl border border-brand-200 bg-brand-50 p-4 text-sm leading-relaxed text-brand-800 dark:border-brand-900 dark:bg-brand-950 dark:text-brand-200">{t('upgrade.percentageHelp')}</p>

      <div className="space-y-6 max-w-4xl mx-auto">
        {/* Banner Summary */}
        <div className="bg-white dark:bg-gray-800 p-6 sm:p-8 rounded-2xl border border-gray-200/80 dark:border-gray-700/80 shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="text-xs font-bold text-brand-500 uppercase">
                {result.exam?.course?.code}
              </span>
              <span className="text-gray-300">•</span>
              <span className="text-xs text-gray-500 dark:text-gray-400">{result.exam?.course?.name}</span>
            </div>
            <h1 className="text-2xl font-bold text-gray-800 dark:text-white/90 mb-2">
              {result.exam?.title}
            </h1>
            <span className="text-xs text-gray-500 dark:text-gray-400">
              Published on: {result.published_at ? new Date(result.published_at).toLocaleString() : 'N/A'}
            </span>
          </div>

          <div className="flex items-center gap-4 bg-gray-50 dark:bg-gray-700/40 p-4 rounded-2xl">
            <div className="text-center">
              <span className="text-xs text-gray-500 dark:text-gray-400 block mb-1">Final Score</span>
              <span className="text-2xl font-extrabold text-brand-600 dark:text-brand-400">
                {result.obtained_marks} / {result.total_marks}
              </span>
              <span className="text-xs text-gray-500 dark:text-gray-400 block mt-0.5">
                {result.percentage}%
              </span>
            </div>
            <div className="h-12 w-px bg-gray-200 dark:bg-gray-600" />
            <div className="text-center">
              <span className="text-xs text-gray-500 dark:text-gray-400 block mb-1">Grade / GPA</span>
              <div className="mb-1">
                <GradeBadge grade={result.grade} status={result.status} />
              </div>
              <span className="text-xs font-bold text-gray-700 dark:text-gray-300">
                GPA {result.grade_point.toFixed(2)}
              </span>
            </div>
          </div>
        </div>

        {/* Question-by-Question Analysis */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-gray-800 dark:text-white/90 text-base">
              Question-by-Question Score Breakdown
            </h3>
            <Link to="/student/results">
              <Button variant="outline" size="sm">← Back to Results</Button>
            </Link>
          </div>

          {result.attempt?.answers?.map((ans, idx) => {
            const q = ans.question;
            const isWritten = q?.type === 'written';

            return (
              <div
                key={ans.id || idx}
                className="bg-white dark:bg-gray-800 p-6 rounded-2xl border border-gray-200/80 dark:border-gray-700/80 shadow-xs space-y-4"
              >
                <div className="flex items-center justify-between pb-3 border-b border-gray-100 dark:border-gray-700">
                  <div className="flex items-center gap-2">
                    <span className="w-7 h-7 rounded-lg bg-brand-500 text-white font-bold text-xs flex items-center justify-center">
                      Q{idx + 1}
                    </span>
                    <span className="text-xs font-bold uppercase text-gray-400">
                      {q?.type === 'mcq' ? 'Multiple Choice' : q?.type === 'true_false' ? 'True / False' : 'Written / Descriptive'}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-gray-700 dark:text-gray-200">
                      Obtained: {ans.marks_obtained !== null ? ans.marks_obtained : 0} / {q?.marks} Marks
                    </span>
                    {ans.is_correct ? (
                      <Badge color="success" size="sm">Correct</Badge>
                    ) : (
                      <Badge color="error" size="sm">Incorrect</Badge>
                    )}
                  </div>
                </div>

                <p className="text-sm font-semibold text-gray-800 dark:text-gray-100 whitespace-pre-line">
                  {q?.question_text}
                </p>

                {/* MCQ Breakdown */}
                {!isWritten ? (
                  <div className="space-y-2 pt-2">
                    {q?.options?.map((opt, oIdx) => {
                      const isSelected = ans.selected_option_id === opt.id;
                      const isCorrect = opt.is_correct;

                      let optClasses = 'border-gray-200 dark:border-gray-700 bg-gray-50/50 dark:bg-gray-700/20 text-gray-700 dark:text-gray-300';
                      if (isCorrect) {
                        optClasses = 'border-success-500 bg-success-50/50 dark:bg-success-500/10 text-success-700 dark:text-success-300 font-semibold';
                      } else if (isSelected && !isCorrect) {
                        optClasses = 'border-error-500 bg-error-50/50 dark:bg-error-500/10 text-error-700 dark:text-error-300 font-semibold';
                      }

                      return (
                        <div
                          key={opt.id || oIdx}
                          className={`flex items-center justify-between p-3 rounded-xl border text-sm ${optClasses}`}
                        >
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-xs uppercase opacity-75">
                              {String.fromCharCode(65 + oIdx)}.
                            </span>
                            <span>{opt.option_text}</span>
                          </div>
                          <div className="flex items-center gap-2 text-xs">
                            {isSelected && (
                              <span className="px-2 py-0.5 rounded bg-gray-200 dark:bg-gray-600 text-gray-700 dark:text-gray-200 font-medium">
                                Your Selection
                              </span>
                            )}
                            {isCorrect && (
                              <span className="px-2 py-0.5 rounded bg-success-500 text-white font-bold">
                                Correct Answer
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  /* Written Answer Breakdown */
                  <div className="space-y-3 pt-2">
                    <div>
                      <span className="text-xs font-semibold text-gray-400 block mb-1">Your Submitted Response:</span>
                      <div className="p-4 bg-gray-50 dark:bg-gray-900/50 rounded-xl border border-gray-200 dark:border-gray-700 text-sm text-gray-800 dark:text-gray-100 whitespace-pre-line">
                        {ans.written_answer || <span className="italic text-gray-400">No response submitted.</span>}
                      </div>
                    </div>

                    {ans.teacher_feedback && (
                      <div className="p-3 bg-brand-50 dark:bg-brand-500/10 rounded-xl border border-brand-200 dark:border-brand-500/20 text-xs text-brand-700 dark:text-brand-300">
                        💬 <strong>Instructor Feedback:</strong> {ans.teacher_feedback}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </>
  );
}
