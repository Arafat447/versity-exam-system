import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import type { Exam } from '@/types/exam.types';
import Button from '@/components/ui/button/Button';
import PageMeta from '@/components/common/PageMeta';
export default function ExamReadiness({ exam, busy, error, onBegin }: { exam: Exam; busy: boolean; error: string; onBegin: () => void }) {
 const [now, setNow] = useState(Date.now);
 useEffect(() => { const timer = window.setInterval(() => setNow(Date.now()), 1000); return () => window.clearInterval(timer); }, []);
 const { t } = useTranslation();
 const attempt = exam.student_attempt || exam.attempts?.[0];
 const resuming = attempt?.status === 'in_progress';
 const available = resuming || ((exam.status === 'published' || exam.status === 'ongoing') && new Date(exam.scheduled_at).getTime() <= now);
 return <div className="mx-auto max-w-2xl space-y-6">
 <PageMeta title={exam.title + ' | University Exam System'} description={t('upgrade.ready')} />
 <Link to="/student/exams" className="text-sm font-medium text-brand-600 dark:text-brand-400">{t('upgrade.back')}</Link>
 <div className="space-y-6 rounded-2xl border border-gray-200 bg-white p-6 sm:p-8 dark:border-gray-800 dark:bg-gray-900">
 <div><p className="mb-2 text-sm font-semibold text-brand-600 dark:text-brand-400">{t('upgrade.ready')}</p><h1 className="text-2xl font-semibold text-gray-900 dark:text-white">{exam.title}</h1><p className="mt-2 text-sm text-gray-500 dark:text-gray-400">{exam.course?.name}</p></div>
 <dl className="grid grid-cols-2 gap-5 rounded-xl bg-gray-50 p-5 dark:bg-gray-800">{[
 [t('upgrade.duration'), t('upgrade.minutes', {count: exam.duration_minutes})], [t('upgrade.marks'), exam.total_marks], [t('upgrade.pass'), exam.pass_marks], [t('upgrade.scheduled'), new Date(exam.scheduled_at).toLocaleString()]
 ].map(([label,value]) => <div key={label}><dt className="text-xs text-gray-500 dark:text-gray-400">{label}</dt><dd className="mt-1 text-sm font-semibold text-gray-900 dark:text-white">{value}</dd></div>)}</dl>
 <p className="text-sm leading-relaxed text-gray-600 dark:text-gray-300">{t(resuming ? 'upgrade.resumeHelp' : 'upgrade.readyHelp')}</p><p className="text-sm leading-relaxed text-gray-600 dark:text-gray-300">{t('upgrade.rules')}</p>
 {error && <p role="alert" className="rounded-lg bg-error-50 p-4 text-sm text-error-700 dark:bg-error-950 dark:text-error-200">{error}</p>}
 {!available && <p role="status" className="text-sm text-gray-600 dark:text-gray-300">{t('upgrade.unavailable')}</p>}
 <Button disabled={busy || !available} onClick={onBegin} className="w-full">{t(busy ? 'upgrade.loading' : resuming ? 'upgrade.resume' : 'upgrade.begin')}</Button>
 </div></div>;
}
