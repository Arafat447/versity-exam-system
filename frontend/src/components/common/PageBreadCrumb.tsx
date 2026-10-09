import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { ChevronLeftIcon } from '@/icons';
export default function PageBreadcrumb({ pageTitle }: { pageTitle: string }) {
  const { t } = useTranslation();
  return <div className="mb-8 space-y-3">
    <nav aria-label={t('ux.breadcrumb')}><ol className="flex flex-wrap items-center gap-2 text-sm text-gray-500 dark:text-gray-400">
      <li><Link to="/" className="hover:text-brand-600 dark:hover:text-brand-400">{t('ux.home')}</Link></li>
      <li aria-hidden="true"><ChevronLeftIcon className="size-4 rotate-180 rtl:rotate-0" /></li>
      <li aria-current="page" className="text-gray-700 dark:text-gray-300">{pageTitle}</li>
    </ol></nav>
    <h1 className="text-2xl font-semibold tracking-tight text-gray-900 sm:text-3xl dark:text-white">{pageTitle}</h1>
  </div>;
}
