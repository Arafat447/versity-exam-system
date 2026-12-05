import { useTranslation } from 'react-i18next';
import { useSidebar } from "@/context/SidebarContext";
import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router";
import { useAuth } from "@/context/AuthContext";
import {
  CloseIcon,
  GridIcon,
  HorizontaLDots,
  ListIcon,
  PageIcon,
  TableIcon,
  UserCircleIcon,
} from "../icons";
import { cn } from "../utils";

type NavItem = {
  name: string;
  icon: React.ReactNode;
  path?: string;
  badge?: string;
};

const AppSidebar: React.FC = () => {
  const { t } = useTranslation();
  const sidebarRef = useRef<HTMLElement>(null);
  const [isDesktop, setIsDesktop] = useState(() => window.matchMedia('(min-width: 1280px)').matches);
  useEffect(() => {
    const media = window.matchMedia('(min-width: 1280px)');
    const update = () => setIsDesktop(media.matches);
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);
  const { isExpanded, isMobileOpen, isHovered, setIsHovered, setIsMobileOpen } = useSidebar();
  const location = useLocation();
  const { user, role, logout } = useAuth();

  useEffect(() => {
    if (!isMobileOpen) return;
    const previousFocus = document.activeElement as HTMLElement | null;
    const first = sidebarRef.current?.querySelector<HTMLElement>('button, a[href]');
    first?.focus();
    const close = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsMobileOpen(false);
      if (event.key === 'Tab') {
        const items = Array.from(sidebarRef.current?.querySelectorAll<HTMLElement>('button, a[href]') || []).filter(item => item.getClientRects().length > 0);
        if (event.shiftKey && document.activeElement === items[0]) { event.preventDefault(); items.at(-1)?.focus(); }
        else if (!event.shiftKey && document.activeElement === items.at(-1)) { event.preventDefault(); items[0]?.focus(); }
      }
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', close);
    return () => { document.body.style.overflow = previousOverflow; document.removeEventListener('keydown', close); previousFocus?.focus(); };
  }, [isMobileOpen, setIsMobileOpen]);

  const isActive = useCallback(
    (path: string) => location.pathname === path || (path !== '/' && location.pathname.startsWith(path + '/') && !(path === '/teacher/exams' && location.pathname === '/teacher/exams/create')),
    [location.pathname],
  );

  // Dynamic role-based navigation items
  const getNavItems = (): { main: NavItem[]; others: NavItem[] } => {
    if (role === 'admin') {
      return {
        main: [
          { name: 'Admin Dashboard', icon: <GridIcon fontSize={20} />, path: '/admin/dashboard' },
          { name: 'Departments', icon: <TableIcon fontSize={20} />, path: '/admin/departments' },
          { name: 'Faculty & Teachers', icon: <UserCircleIcon fontSize={20} />, path: '/admin/teachers' },
          { name: 'Student Records', icon: <PageIcon fontSize={20} />, path: '/admin/students' },
          { name: 'Courses', icon: <ListIcon fontSize={20} />, path: '/admin/courses' },
          { name: 'Exam Rooms', icon: <TableIcon fontSize={20} />, path: '/admin/rooms' },
          { name: 'Results & Publication', icon: <TableIcon fontSize={20} />, path: '/teacher/results' },
        ],
        others: [
          { name: 'User Profile', icon: <UserCircleIcon fontSize={20} />, path: '/profile' },
        ],
      };
    } else if (role === 'teacher') {
      return {
        main: [
          { name: 'Teacher Dashboard', icon: <GridIcon fontSize={20} />, path: '/teacher/dashboard' },
          { name: 'My Examinations', icon: <ListIcon fontSize={20} />, path: '/teacher/exams' },
          { name: 'Schedule New Exam', icon: <PageIcon fontSize={20} />, path: '/teacher/exams/create' },
          { name: 'Exam Routines', icon: <TableIcon fontSize={20} />, path: '/teacher/routines' },
          { name: 'Results & Publication', icon: <TableIcon fontSize={20} />, path: '/teacher/results' },
        ],
        others: [
          { name: 'User Profile', icon: <UserCircleIcon fontSize={20} />, path: '/profile' },
        ],
      };
    } else {
      // Student or default
      return {
        main: [
          { name: 'Student Dashboard', icon: <GridIcon fontSize={20} />, path: '/student/dashboard' },
          { name: 'Available Exams', icon: <ListIcon fontSize={20} />, path: '/student/exams' },
          { name: 'My Exam Seat', icon: <PageIcon fontSize={20} />, path: '/student/my-seat' },
          { name: 'My Results', icon: <TableIcon fontSize={20} />, path: '/student/results' },
        ],
        others: [
          { name: 'User Profile', icon: <UserCircleIcon fontSize={20} />, path: '/profile' },
        ],
      };
    }
  };

  const { main: currentNavItems, others: currentOthersItems } = getNavItems();

  const renderMenuItems = (items: NavItem[]) => (
    <ul className="flex flex-col gap-1">
      {items.map((nav) => (
        <li key={nav.name}>
          <Link
            aria-label={nav.name}
            title={nav.name}
            aria-current={isActive(nav.path || '') ? 'page' : undefined}
            onClick={() => setIsMobileOpen(false)}
            to={nav.path || '/'}
            className={`group menu-item ${
              isActive(nav.path || '') ? 'menu-item-active' : 'menu-item-inactive'
            } flex items-center gap-3 px-3.5 py-2.5 rounded-xl transition text-sm font-medium`}
          >
            <span
              className={`menu-item-icon-size ${
                isActive(nav.path || '') ? 'menu-item-icon-active text-brand-500' : 'menu-item-icon-inactive text-gray-400'
              }`}
            >
              {nav.icon}
            </span>
            {(isExpanded || isHovered || isMobileOpen) && (
              <span className="menu-item-text font-medium text-gray-700 dark:text-gray-200 group-hover:text-brand-500">
                {nav.name}
              </span>
            )}
          </Link>
        </li>
      ))}
    </ul>
  );

  return (
    <aside ref={sidebarRef} inert={!isDesktop && !isMobileOpen} role={isMobileOpen ? "dialog" : undefined} aria-modal={isMobileOpen || undefined} aria-label={t("upgrade.navigation")} id="app-navigation"
      className={cn(
        'fixed inset-s-0 top-0 z-50 flex h-screen flex-col border-e border-gray-200 bg-white px-5 text-gray-900 transition-all duration-300 ease-in-out xl:translate-x-0 xl:rtl:translate-x-0 dark:border-gray-800 dark:bg-gray-900 justify-between',
        isExpanded || isMobileOpen ? 'w-72.5' : isHovered ? 'w-72.5' : 'w-22.5',
        isMobileOpen ? 'translate-x-0' : '-translate-x-full rtl:translate-x-full',
      )}
      onMouseEnter={() => !isExpanded && setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <div>
        <button type="button" onClick={() => setIsMobileOpen(false)} aria-label={t('ux.close')} className="absolute end-3 top-3 flex size-11 items-center justify-center rounded-lg text-gray-600 xl:hidden dark:text-gray-300"><CloseIcon className="size-5" /></button>
        {/* Brand Logo */}
        <div
          className={cn(
            'flex py-6 items-center gap-3',
            !isExpanded && !isHovered ? 'xl:justify-center' : 'justify-start',
          )}
        >
          <div className="w-10 h-10 rounded-xl bg-brand-500 text-white flex items-center justify-center font-bold text-base shadow-md shadow-brand-500/20">
            UES
          </div>
          {(isExpanded || isHovered || isMobileOpen) && (
            <div>
              <span className="font-bold text-base text-gray-800 dark:text-white block leading-tight">
                University
              </span>
              <span className="text-[10px] uppercase font-bold text-brand-500 tracking-wider">
                Exam System
              </span>
            </div>
          )}
        </div>

        {/* Nav Items */}
        <div className="no-scrollbar flex flex-col overflow-y-auto duration-300 ease-linear max-h-[calc(100vh-220px)]">
          <nav className="mb-6">
            <div className="flex flex-col gap-4">
              <div>
                <h2
                  className={`mb-3 flex text-xs font-semibold uppercase tracking-wider text-gray-400 ${
                    !isExpanded && !isHovered ? 'xl:justify-center' : 'justify-start'
                  }`}
                >
                  {isExpanded || isHovered || isMobileOpen ? (
                    `${role ? role.toUpperCase() : 'PORTAL'} MENU`
                  ) : (
                    <HorizontaLDots className="size-6" />
                  )}
                </h2>
                {renderMenuItems(currentNavItems)}
              </div>

              <div>
                <h2
                  className={`mb-3 flex text-xs font-semibold uppercase tracking-wider text-gray-400 ${
                    !isExpanded && !isHovered ? 'xl:justify-center' : 'justify-start'
                  }`}
                >
                  {isExpanded || isHovered || isMobileOpen ? 'SETTINGS' : <HorizontaLDots className="size-6" />}
                </h2>
                {renderMenuItems(currentOthersItems)}
              </div>
            </div>
          </nav>
        </div>
      </div>

      {/* User Info & Logout Footer */}
      {(isExpanded || isHovered || isMobileOpen) && user && (
        <div className="py-4 border-t border-gray-100 dark:border-gray-800 mb-2">
          <div className="flex items-center justify-between p-2 rounded-xl bg-gray-50 dark:bg-gray-800/80 mb-2">
            <div className="overflow-hidden">
              <span className="text-xs font-bold text-gray-800 dark:text-white block truncate">
                {user.name}
              </span>
              <span className="text-[10px] uppercase font-semibold text-brand-500 block">
                {role || 'User'}
              </span>
            </div>
            <button
              onClick={() => logout()}
              title="Sign Out"
              className="text-xs text-error-500 hover:text-error-600 font-semibold p-1.5 hover:bg-error-50 dark:hover:bg-error-500/10 rounded-lg transition"
            >
              Logout
            </button>
          </div>
        </div>
      )}
    </aside>
  );
};

export default AppSidebar;
