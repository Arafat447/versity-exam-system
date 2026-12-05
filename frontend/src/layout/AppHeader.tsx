import { ThemeToggleButton } from '@/components/common/ThemeToggleButton';
import UserDropdown from '@/components/header/UserDropdown';
import { useSidebar } from '@/context/SidebarContext';
import { ListIcon, CloseIcon } from '@/icons';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';

export default function AppHeader() {
  const { t } = useTranslation();
  const { isExpanded, isMobileOpen, toggleSidebar, toggleMobileSidebar } = useSidebar();
  return (
    <header className="sticky top-0 z-30 border-b border-gray-200 bg-white/95 backdrop-blur-md dark:border-gray-800 dark:bg-gray-900/95">
      <div className="flex min-h-20 items-center justify-between gap-3 px-4 md:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <button type="button" aria-label={t('ux.toggleNavigation')} aria-controls="app-navigation" aria-expanded={isMobileOpen || isExpanded}
            onClick={() => window.innerWidth >= 1280 ? toggleSidebar() : toggleMobileSidebar()}
            className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-gray-200 text-gray-600 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800">
            {isMobileOpen ? <CloseIcon className="size-5" /> : <ListIcon className="size-5" />}
          </button>
          <Link to="/" className="min-w-0">
            <span className="block text-base font-bold tracking-tight text-gray-900 dark:text-white">University Exam System</span>
            <span className="hidden text-xs text-gray-500 sm:block dark:text-gray-400">{t('ux.portal')}</span>
          </Link>
        </div>
        <div className="flex min-w-0 items-center gap-3"><ThemeToggleButton /><UserDropdown /></div>
      </div>
    </header>
  );
}
