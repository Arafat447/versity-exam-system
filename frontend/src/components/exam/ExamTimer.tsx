import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { TimeIcon } from '@/icons';
export default function ExamTimer({ remainingSeconds, onTimeUp }: { remainingSeconds: number; onTimeUp: () => void }) {
 const { t } = useTranslation();
 const fired = useRef(false);
 useEffect(() => { if (remainingSeconds <= 0 && !fired.current) { fired.current = true; onTimeUp(); } }, [remainingSeconds, onTimeUp]);
 const seconds = Math.max(0, remainingSeconds);
 const formatted = [Math.floor(seconds / 3600), Math.floor(seconds % 3600 / 60), seconds % 60].map(value => String(value).padStart(2, '0')).join(':');
 return <div className={seconds <= 60 ? 'flex items-center gap-2 rounded-xl border border-error-300 bg-error-50 px-4 py-2 text-error-700 dark:border-error-700 dark:bg-error-950 dark:text-error-200' : 'flex items-center gap-2 rounded-xl border border-brand-200 bg-brand-50 px-4 py-2 text-brand-700 dark:border-brand-800 dark:bg-brand-950 dark:text-brand-200'}>
 <TimeIcon className="size-5" /><div><span className="block text-xs font-medium">{t('upgrade.timeRemaining')}</span><span role="timer" aria-live="off" className="font-mono text-lg font-bold tabular-nums">{formatted}</span></div></div>;
}
