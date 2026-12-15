import { useState } from 'react';
import { flushSync } from 'react-dom';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { LogIn, LogOut, Menu, X } from 'lucide-react';
import FixItLogo, { FixItMark } from '../brand/FixItLogo';
import { useI18n } from '../../i18n/LanguageContext';
import { ROLES, ROLE_HOME } from '../../utils/constants';

/**
 * Shared shell for all three role dashboards.
 * navItems: [{ to, label, icon, badge? }]
 */
export default function DashboardLayout({ navItems, user, onLogout, search, actions, sidebarExtra, children }) {
  const [open, setOpen] = useState(false);
  const { t } = useI18n();
  const navigate = useNavigate();
  const handleLogout = () => {
    // I-commit muna ang pag-clear ng session bago lumipat. Kung hindi, nasa
    // /staff o /admin pa ang route habang nawawala ang session, kaya mauna itong
    // mag-redirect sa /login at doon natatapos ang Staff/Admin imbes na sa portal.
    flushSync(onLogout);
    navigate(ROLE_HOME[ROLES.REPORTER], { replace: true }); // balik sa Community Portal
  };
  const initial = (user?.full_name || 'U').charAt(0).toUpperCase();

  return (
    <div className="flex h-dvh bg-slate-50 font-sans antialiased text-slate-800 print:block print:h-auto print:bg-white">
      {open && <div className="fixed inset-0 z-30 bg-slate-900/40 lg:hidden" onClick={() => setOpen(false)} />}

      {/* SIDEBAR */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-72 max-w-[85vw] bg-white border-r border-slate-200 flex flex-col justify-between p-4 overflow-y-auto transition-transform duration-200 lg:static lg:translate-x-0 print:hidden ${open ? 'translate-x-0' : '-translate-x-full'}`}
      >
        <div>
          <div className="flex items-center justify-between px-2 py-3 mb-6">
            <div className="flex items-center gap-3 min-w-0">
              <FixItLogo markClassName="w-10 h-10" wordmarkClassName="text-lg" taglineClassName="text-xs text-slate-400 mt-1" />
            </div>
            <button
              className="lg:hidden -mr-1 inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl text-slate-400 hover:bg-slate-100"
              onClick={() => setOpen(false)}
              aria-label="Close menu"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <nav className="space-y-1">
            <p className="px-3 text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">{t('shell.workspace')}</p>
            {navItems.map(({ to, label, icon: Icon, badge }) => (
              <NavLink
                key={to}
                to={to}
                onClick={() => setOpen(false)}
                className={({ isActive }) =>
                  `w-full flex items-center justify-between gap-2 px-3 py-3 min-h-11 rounded-lg text-sm font-medium transition-colors ${isActive ? 'bg-blue-50 text-blue-600' : 'text-slate-600 hover:bg-slate-100'}`
                }
              >
                <span className="flex items-center gap-3">
                  <Icon className="w-5 h-5" />
                  {label}
                </span>
                {badge != null && badge > 0 && (
                  <span className="bg-slate-100 text-slate-600 text-xs px-2 py-0.5 rounded-full font-semibold">{badge}</span>
                )}
              </NavLink>
            ))}
          </nav>

          {sidebarExtra}
        </div>

        {user?.isGuest ? (
          <div className="pt-4 mt-6 border-t border-slate-100">
            <Link
              to="/login"
              onClick={() => setOpen(false)}
              className="w-full flex items-center justify-center gap-2 bg-white text-slate-700 text-sm font-semibold min-h-11 py-2.5 px-3 border border-slate-200 rounded-xl shadow-sm hover:bg-slate-50 hover:text-blue-600 transition-colors"
            >
              <LogIn className="w-4 h-4" /> {t('shell.login')}
            </Link>
            <p className="text-[11px] text-slate-400 text-center mt-2">{t('shell.noSignIn')}</p>
          </div>
        ) : (
          <div className="pt-4 mt-6 border-t border-slate-100 flex items-center justify-between">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 bg-blue-100 text-blue-700 rounded-full flex items-center justify-center font-bold text-sm shrink-0">
                {initial}
              </div>
              <div className="overflow-hidden">
                <p className="text-sm font-semibold text-slate-800 truncate">{user?.full_name || 'User'}</p>
                <p className="text-xs text-slate-400 truncate">{user?.role}</p>
              </div>
            </div>
            <button onClick={handleLogout} title={t('shell.signOut')} aria-label={t('shell.signOut')} className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center text-slate-400 hover:text-red-600 p-2 rounded-lg transition-colors">
              <LogOut className="w-5 h-5" />
            </button>
          </div>
        )}
      </aside>

      {/* MAIN */}
      <main className="flex-1 min-w-0 flex flex-col overflow-y-auto print:overflow-visible print:h-auto">
        <header className="bg-white border-b border-slate-200 px-3 sm:px-8 py-2.5 sm:py-4 flex flex-wrap items-center gap-2 sm:gap-3 sticky top-0 z-20 print:hidden">
          <button className="lg:hidden -ml-1 inline-flex min-h-11 min-w-11 items-center justify-center text-slate-500 hover:bg-slate-100 rounded-xl" onClick={() => setOpen(true)} aria-label="Open menu">
            <Menu className="w-5 h-5" />
          </button>
          <FixItMark className="lg:hidden w-7 h-7 shrink-0" />
          <div className="flex-1 min-w-0 max-w-xl">{search}</div>
          {actions && <div className="flex items-center gap-2 sm:gap-3 ml-auto shrink-0">{actions}</div>}
        </header>
        <div className="p-4 sm:p-8 max-w-6xl w-full mx-auto space-y-5 sm:space-y-6 print:max-w-none print:p-0">{children}</div>
      </main>
    </div>
  );
}
