import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import PageMeta from '@/components/common/PageMeta';
import PageBreadCrumb from '@/components/common/PageBreadCrumb';
import Input from '@/components/form/input/InputField';
import Button from '@/components/ui/button/Button';
import { ListIcon } from '@/icons';
import { examService } from '@/services/exam.service';
import type { Exam } from '@/types/exam.types';
import ExamCard from '@/components/exam/ExamCard';

export default function AvailableExams() {
  const { t } = useTranslation();
  const [exams, setExams] = useState<Exam[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [search, setSearch] = useState('');
  const fetchExams = () => {
    setLoading(true); setError(false);
    examService.getAvailableForStudent().then(setExams).catch(() => setError(true)).finally(() => setLoading(false));
  };
  useEffect(() => {
    let active = true;
    examService.getAvailableForStudent()
      .then(data => { if (active) setExams(data); })
      .catch(() => { if (active) setError(true); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);
  const query = search.trim().toLocaleLowerCase();
  const filteredExams = exams.filter(e => [e.title, e.course?.code, e.course?.name].some(value => value?.toLocaleLowerCase().includes(query)));
  return <>
    <PageMeta title="Available Examinations | University Exam System" description="Browse university examinations" />
    <PageBreadCrumb pageTitle={t('ux.browse')} />
    <section className="space-y-6" aria-busy={loading}>
      <div className="rounded-2xl border border-brand-200 bg-brand-50 p-5 sm:p-6 dark:border-brand-900 dark:bg-brand-950">
        <p className="mb-5 text-sm leading-relaxed text-brand-800 dark:text-brand-200">{t('ux.browseHelp')}</p>
        <label htmlFor="exam-search" className="mb-2 block text-sm font-medium text-gray-800 dark:text-gray-200">{t('ux.search')}</label>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="min-w-0 flex-1"><Input id="exam-search" type="search" value={search} onChange={e => setSearch(e.target.value)} className="bg-white dark:bg-gray-900" /></div>
          {search && <Button variant="outline" onClick={() => setSearch('')}>{t('ux.clear')}</Button>}
        </div>
      </div>
      {loading ? <div role="status" className="rounded-2xl border border-gray-200 bg-white p-12 text-center text-gray-600 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-300">{t('ux.loading')}</div>
        : error ? <div role="alert" className="space-y-4 rounded-2xl border border-error-200 bg-error-50 p-8 text-center text-error-700 dark:border-error-900 dark:bg-error-950 dark:text-error-200"><p>{t('ux.loadError')}</p><Button onClick={fetchExams}>{t('ux.retry')}</Button></div>
        : <><p role="status" className="text-sm font-medium text-gray-600 dark:text-gray-400">{t('ux.count', { count: filteredExams.length })}</p>
          {filteredExams.length ? <div className="grid grid-cols-1 gap-5 md:grid-cols-2 2xl:grid-cols-3">{filteredExams.map(exam => <ExamCard key={exam.id} exam={exam} role="student" />)}</div>
            : <div className="rounded-2xl border border-dashed border-gray-300 bg-white px-6 py-12 text-center dark:border-gray-700 dark:bg-gray-900">
              <ListIcon className="mx-auto mb-4 size-10 text-brand-500" />
              <h2 className="mb-2 text-lg font-semibold text-gray-900 dark:text-white">{t(query ? 'ux.noMatches' : 'ux.empty')}</h2>
              <p className="mb-5 text-sm text-gray-500 dark:text-gray-400">{t(query ? 'ux.noMatchesHelp' : 'ux.emptyHelp')}</p>
              {query && <Button variant="outline" onClick={() => setSearch('')}>{t('ux.clear')}</Button>}
            </div>}
        </>}
    </section>
  </>;
}
