import { examService } from '@/services/exam.service';
import { Link } from 'react-router';
import type { Exam } from '@/types/exam.types';
import { useTranslation } from 'react-i18next';
import LoadError from '@/components/common/LoadError';
import { useEffect, useState } from 'react';
import PageMeta from '@/components/common/PageMeta';
import PageBreadCrumb from '@/components/common/PageBreadCrumb';
import { resultService } from '@/services/result.service';
import type { Result } from '@/types/exam.types';
import ResultCard from '@/components/exam/ResultCard';

export default function MyResults() {
  const { t } = useTranslation();
  const [pending, setPending] = useState<Exam[]>([]);
  const [results, setResults] = useState<Result[]>([]);
  const [loadError, setLoadError] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([resultService.getStudentResults(), examService.getAvailableForStudent()])
      .then(([results, exams]) => {
        setResults(results);
        setPending(exams.filter(exam => exam.attempts?.some(attempt => attempt.status !== 'in_progress') && !results.some(result => result.exam_id === exam.id)));
      })
      .catch(() => setLoadError(true))
      .finally(() => setLoading(false));
  }, []);

  if (loadError) return <LoadError />;

  return (
    <>
      <PageMeta
        title="My Examination Results | University Exam System"
        description="View published academic examination scores, letter grades, and GPA transcripts"
      />
      <PageBreadCrumb pageTitle="My Academic Results" />
      <p className="mb-6 rounded-xl border border-brand-200 bg-brand-50 p-4 text-sm leading-relaxed text-brand-800 dark:border-brand-900 dark:bg-brand-950 dark:text-brand-200">{t('upgrade.resultHelp')}</p>

      <div className="space-y-6">
        {!!pending.length && <section className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900"><h2 className="mb-3 text-lg font-semibold text-gray-900 dark:text-white">{t('upgrade.pendingResults')}</h2><ul className="divide-y divide-gray-100 dark:divide-gray-800">{pending.map(exam => <li key={exam.id} className="flex flex-wrap justify-between gap-3 py-3"><span className="text-sm font-medium text-gray-800 dark:text-gray-200">{exam.title}</span><span className="text-sm text-gray-500 dark:text-gray-400">{t(exam.attempts?.[0]?.status === 'submitted' ? 'upgrade.awaitingGrading' : 'upgrade.awaitingPublication')}</span></li>)}</ul></section>}
        {loading ? (
          <div className="p-16 text-center">
            <div className="w-8 h-8 border-4 border-brand-500 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
            <span className="text-sm text-gray-400">Loading your results...</span>
          </div>
        ) : results.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {results.map((result) => (
              <ResultCard key={result.id} result={result} />
            ))}
          </div>
        ) : (
          <div className="bg-white dark:bg-gray-800 p-16 rounded-2xl border border-gray-200/80 dark:border-gray-700/80 text-center text-gray-400">
            <p>No published examination results yet.</p>
            <Link to="/student/exams" className="mt-4 inline-block font-medium text-brand-600 dark:text-brand-400">{t("upgrade.back")}</Link>
          </div>
        )}
      </div>
    </>
  );
}
