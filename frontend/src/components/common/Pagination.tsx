import { useTranslation } from 'react-i18next';
import Button from '@/components/ui/button/Button';

interface PaginationProps {
  page: number;
  pages: number;
  total: number;
  setPage: (value: number) => void;
}

function getPageItems(current: number, totalPages: number): (number | 'ellipsis-start' | 'ellipsis-end')[] {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, idx) => idx + 1);
  }
  const items: (number | 'ellipsis-start' | 'ellipsis-end')[] = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(totalPages - 1, current + 1);

  if (start > 2) items.push('ellipsis-start');
  for (let p = start; p <= end; p++) items.push(p);
  if (end < totalPages - 1) items.push('ellipsis-end');

  items.push(totalPages);
  return items;
}

export default function Pagination({ page, pages, total, setPage }: PaginationProps) {
  const { t } = useTranslation();
  const pageItems = getPageItems(page, pages);

  return (
    <nav
      aria-label={t('upgrade.pagination')}
      className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-t border-gray-100 bg-gray-50/60 px-6 py-4 dark:border-gray-700/80 dark:bg-gray-800/60"
    >
      <p role="status" className="text-xs sm:text-sm font-medium text-gray-500 dark:text-gray-400 tabular-nums">
        {t('upgrade.pageCount', { page, pages, total })}
      </p>

      <div className="flex flex-wrap items-center gap-1.5">
        <Button
          size="sm"
          variant="outline"
          disabled={page <= 1}
          onClick={() => setPage(page - 1)}
        >
          {t('upgrade.previous')}
        </Button>

        {pages > 1 && (
          <div className="flex items-center gap-1">
            {pageItems.map((item) =>
              typeof item === 'string' ? (
                <span
                  key={item}
                  aria-hidden="true"
                  className="px-2 text-sm text-gray-400 dark:text-gray-500 select-none"
                >
                  …
                </span>
              ) : (
                <button
                  key={item}
                  type="button"
                  aria-current={item === page ? 'page' : undefined}
                  onClick={() => setPage(item)}
                  className={`min-w-8.5 h-8.5 px-2.5 rounded-lg text-xs font-semibold tabular-nums transition-colors ${
                    item === page
                      ? 'bg-brand-500 text-white shadow-xs'
                      : 'border border-gray-200 bg-white text-gray-700 hover:bg-gray-100 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300 dark:hover:bg-gray-700'
                  }`}
                >
                  {item}
                </button>
              )
            )}
          </div>
        )}

        <Button
          size="sm"
          variant="outline"
          disabled={page >= pages}
          onClick={() => setPage(page + 1)}
        >
          {t('upgrade.next')}
        </Button>
      </div>
    </nav>
  );
}
