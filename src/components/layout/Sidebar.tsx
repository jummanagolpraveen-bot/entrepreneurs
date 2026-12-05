import { NavLink } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  LayoutDashboard,
  FileText,
  ReceiptIndianRupee,
  Users,
  Megaphone,
  Settings,
  Store,
  Moon,
  Sun,
} from 'lucide-react';
import { useApp } from '../../store/AppContext';

export function Sidebar() {
  const { t } = useTranslation();
  const { shop, theme, toggleTheme } = useApp();

  const sidebarItems = [
    { to: '/', label: t('nav.dashboard'), icon: LayoutDashboard },
    { to: '/invoices', label: t('nav.invoices'), icon: FileText },
    { to: '/expenses', label: t('nav.expenses'), icon: ReceiptIndianRupee },
    { to: '/customers', label: t('nav.customers'), icon: Users },
    { to: '/offers', label: t('nav.weeklyOffers'), icon: Megaphone },
    { to: '/settings', label: t('nav.settings'), icon: Settings },
  ];

  return (
    <aside
      aria-label="Desktop sidebar"
      className="hidden md:flex md:w-64 md:flex-col md:fixed md:inset-y-0 bg-white dark:bg-stone-900 border-r border-stone-200 dark:border-stone-800"
    >
      <div className="flex items-center gap-3 px-5 py-5 border-b border-stone-200 dark:border-stone-800">
        <div className="w-10 h-10 rounded-xl bg-[#0E6B57] text-white flex items-center justify-center shrink-0">
          <Store className="w-5 h-5" />
        </div>
        <div className="min-w-0">
          <p className="text-sm font-extrabold text-stone-900 dark:text-stone-100 truncate">
            {t('app.name')}
          </p>
          <p className="text-xs font-medium text-stone-600 dark:text-stone-400 truncate">
            {shop?.name ?? t('app.myShop')}
          </p>
        </div>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1">
        {sidebarItems.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) =>
              `tap-target flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors ${
                isActive
                  ? 'bg-[#0E6B57] text-white shadow-sm'
                  : 'text-stone-700 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800'
              }`
            }
          >
            <Icon className="w-5 h-5 shrink-0" />
            <span className="break-words">{label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="p-3 border-t border-stone-200 dark:border-stone-800">
        <button
          type="button"
          onClick={toggleTheme}
          className="tap-target w-full flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-semibold text-stone-700 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors"
        >
          <span className="flex items-center gap-3">
            {theme === 'dark' ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
            {theme === 'dark' ? t('nav.lightMode') : t('nav.darkMode')}
          </span>
        </button>
      </div>
    </aside>
  );
}
