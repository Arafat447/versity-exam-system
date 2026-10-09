import { useTranslation } from 'react-i18next';
import Button from '@/components/ui/button/Button';
export default function LoadError({ onRetry }: { onRetry?: () => void }) {
 const { t } = useTranslation();
 return <div role="alert" className="space-y-3 rounded-2xl border border-error-200 bg-error-50 p-8 text-center dark:border-error-900 dark:bg-error-950">
 <h2 className="text-lg font-semibold text-error-800 dark:text-error-200">{t('upgrade.loadError')}</h2>
 <p className="text-sm text-error-700 dark:text-error-300">{t('upgrade.loadHelp')}</p>
 <Button onClick={onRetry || (() => window.location.reload())}>{t('ux.retry')}</Button></div>;
}
