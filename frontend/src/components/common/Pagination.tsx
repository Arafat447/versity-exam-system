import { useTranslation } from 'react-i18next';
import Button from '@/components/ui/button/Button';
export default function Pagination({ page, pages, total, setPage }: { page: number; pages: number; total: number; setPage: (value: number) => void }) {
 const { t } = useTranslation();
 return <nav aria-label={t('upgrade.pagination')} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
 <p role="status" className="text-sm text-gray-600 dark:text-gray-300">{t('upgrade.pageCount', { page, pages, total })}</p>
 <div className="flex gap-2"><Button size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage(page - 1)}>{t('upgrade.previous')}</Button><Button size="sm" variant="outline" disabled={page >= pages} onClick={() => setPage(page + 1)}>{t('upgrade.next')}</Button></div>
 </nav>;
}
