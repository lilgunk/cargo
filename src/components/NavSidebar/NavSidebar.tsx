import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { Crown, LogOut, Moon, Plus, Settings, Sun, Home, FolderOpen, Box } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useSettings } from '../../contexts/SettingsContext';

export interface NavSidebarProps {
  activeTab: string;
  onTabChange: (id: string) => void;
  /** asked before signing out or opening the admin panel: both drop the open project */
  mayLeave?: () => boolean;
  /** optional inline controls rendered inside the same 60px bar (used by the planner) */
  plannerSlot?: ReactNode;
  /** optional quick-create action shown on non-planner tabs */
  onNewProject?: () => void;
}

/** Unified 60px top navigation bar (replaces the old dark sidebar + separate header). */
export function NavSidebar({ activeTab, onTabChange, mayLeave = () => true, plannerSlot, onNewProject }: NavSidebarProps) {
  const { user, logout } = useAuth();
  const { t, theme, setTheme } = useSettings();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setMenuOpen(false); };
    const onClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('mousedown', onClick);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('mousedown', onClick);
    };
  }, [menuOpen]);

  const initials = user?.name
    ? user.name.split(' ').map(p => p[0]).join('').slice(0, 2).toUpperCase()
    : 'U';

  const NAV = [
    { id: 'home',         label: t.nav_home,         icon: Home },
    { id: 'projects',     label: t.nav_projects,     icon: FolderOpen },
    { id: 'optimization', label: t.nav_optimization, icon: Box },
  ];

  const isPlanner = activeTab === 'optimization' && !!plannerSlot;

  return (
    <header className="h-[60px] w-full bg-panel border-b border-line/80 flex items-center px-3 sm:px-5 xl:px-6 gap-2 sm:gap-3 xl:gap-5 flex-shrink-0 z-30">
      {/* Real NaStyk logo — always on a light/white surface, never on dark */}
      <button
        type="button"
        onClick={() => onTabChange('home')}
        aria-label={`NaStyk – ${t.nav_home}`}
        className="flex items-center flex-shrink-0 rounded-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent dark:bg-white dark:px-2 dark:py-1"
      >
        <img
          src="/brand/nastyk-logo.webp"
          alt="NaStyk"
          className="h-7 sm:h-8 w-auto block select-none"
        />
      </button>

      {/* Primary navigation — real tabs only: Start, Projekty, Planer */}
      <nav
        aria-label="NaStyk"
        className={`${isPlanner ? 'hidden md:flex' : 'flex'} items-stretch h-full gap-0.5 sm:gap-1 xl:gap-2 flex-shrink-0`}
      >
        {NAV.map(({ id, label }) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onTabChange(id)}
              aria-current={active ? 'page' : undefined}
              className={`relative px-2 xl:px-3 text-[14px] xl:text-[15px] font-medium flex items-center transition-colors whitespace-nowrap ${
                active ? 'text-ink font-semibold' : 'text-muted hover:text-ink'
              }`}
            >
              {label}
              {active && <span className="absolute inset-x-2 bottom-0 h-[2.5px] rounded-full bg-accent" />}
            </button>
          );
        })}
      </nav>

      {/* Optional inline planner project bar (merges Header cleanly into the same 60px row) */}
      {plannerSlot ? (
        <div className="flex-1 min-w-0 flex items-center gap-2 sm:gap-3 md:pl-3 md:border-l md:border-line">
          {plannerSlot}
        </div>
      ) : (
        <div className="flex-1 flex items-center justify-end">
          {onNewProject && activeTab !== 'home' && (
            <button
              type="button"
              onClick={onNewProject}
              className="hidden sm:inline-flex items-center gap-1.5 h-9 px-3.5 rounded-control bg-accent hover:bg-accent-hover text-white text-[13px] font-semibold transition-colors"
            >
              <Plus size={15} />
              {t.dash_new_project}
            </button>
          )}
        </div>
      )}

      {/* Profile menu (Settings, Admin, Theme toggle, Logout + mobile nav fallback on planner) */}
      <div className="relative flex-shrink-0" ref={menuRef}>
        <button
          type="button"
          onClick={() => setMenuOpen(o => !o)}
          aria-expanded={menuOpen}
          aria-haspopup="menu"
          aria-label={t.profile_menu}
          title={user?.name ?? t.profile_menu}
          className="w-10 h-10 rounded-full bg-field hover:bg-accent-soft border border-line flex items-center justify-center text-[13px] font-bold text-ink transition-colors"
        >
          {initials}
        </button>

        {menuOpen && (
          <div
            role="menu"
            className="absolute right-0 top-full mt-2 w-64 bg-panel rounded-panel shadow-float border border-line/70 py-2 z-50 animate-fade-in"
          >
            <div className="px-4 py-2.5 border-b border-line/70">
              <div className="text-[14px] font-semibold text-ink truncate">{user?.name ?? '—'}</div>
              {user?.email && <div className="text-[13px] text-muted truncate">{user.email}</div>}
            </div>

            {/* Compact nav inside menu for mobile planner */}
            {isPlanner && (
              <div className="md:hidden py-1.5 border-b border-line/70">
                {NAV.map(({ id, label, icon: Icon }) => (
                  <button
                    key={id}
                    type="button"
                    role="menuitem"
                    onClick={() => { setMenuOpen(false); onTabChange(id); }}
                    className={`w-full flex items-center gap-3 px-4 py-2 text-[14px] text-left transition-colors ${
                      activeTab === id ? 'text-accent font-semibold bg-accent-soft/60' : 'text-ink hover:bg-field'
                    }`}
                  >
                    <Icon size={16} />{label}
                  </button>
                ))}
              </div>
            )}

            <div className="py-1.5">
              <button
                type="button"
                role="menuitem"
                onClick={() => { setTheme(theme === 'dark' ? 'light' : 'dark'); }}
                className="w-full flex items-center gap-3 px-4 py-2 text-[14px] text-ink hover:bg-field transition-colors text-left"
              >
                {theme === 'dark' ? <Sun size={16} className="text-muted" /> : <Moon size={16} className="text-muted" />}
                <span className="flex-1">{t.settings_theme}</span>
                <span className="text-[13px] text-muted">{theme === 'dark' ? t.settings_dark : t.settings_light}</span>
              </button>

              <button
                type="button"
                role="menuitem"
                onClick={() => { setMenuOpen(false); onTabChange('settings'); }}
                aria-current={activeTab === 'settings' ? 'page' : undefined}
                className={`w-full flex items-center gap-3 px-4 py-2 text-[14px] transition-colors text-left ${
                  activeTab === 'settings' ? 'text-accent font-semibold bg-accent-soft/60' : 'text-ink hover:bg-field'
                }`}
              >
                <Settings size={16} className="text-muted" />{t.nav_settings}
              </button>

              {user?.role === 'admin' && (
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => { setMenuOpen(false); if (mayLeave()) navigate('/admin'); }}
                  className="w-full flex items-center gap-3 px-4 py-2 text-[14px] text-ink hover:bg-field transition-colors text-left"
                >
                  <Crown size={16} className="text-accent" />{t.nav_admin}
                </button>
              )}
            </div>

            <div className="pt-1.5 border-t border-line/70">
              <button
                type="button"
                role="menuitem"
                onClick={() => { setMenuOpen(false); if (mayLeave()) void logout(); }}
                className="w-full flex items-center gap-3 px-4 py-2 text-[14px] text-danger hover:bg-danger-soft transition-colors text-left font-medium"
              >
                <LogOut size={16} />{t.nav_logout}
              </button>
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
