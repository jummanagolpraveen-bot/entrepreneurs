import { NavLink } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  LayoutDashboard,
  FileText,
  ReceiptIndianRupee,
  Users,
  Megaphone,
} from 'lucide-react';

export function BottomNav() {
  const { t } = useTranslation();

  const navItems = [
    { to: '/', label: t('nav.home'), icon: LayoutDashboard },
    { to: '/invoices', label: t('nav.invoices'), icon: FileText },
    { to: '/expenses', label: t('nav.expenses'), icon: ReceiptIndianRupee },
    { to: '/customers', label: t('nav.customers'), icon: Users },
    { to: '/offers', label: t('nav.offers'), icon: Megaphone },
  ];

  return (
    <nav
      aria-label="Mobile navigation"
      className="fixed bottom-0 inset-x-0 z-40 md:hidden bg-white/95 dark:bg-stone-900/95 backdrop-blur border-t border-stone-200 dark:border-stone-800 pb-[env(safe-area-inset-bottom)]"
    >
      <div className="grid grid-cols-5">
        {navItems.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) =>
              `tap-target flex flex-col items-center justify-center gap-0.5 px-1 py-2 text-[11px] font-semibold text-center leading-tight transition-colors ${
                isActive
                  ? 'text-[#0E6B57] dark:text-emerald-400'
                  : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-200'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <div
                  className={`flex items-center justify-center rounded-full px-3 py-1 transition-colors ${
                    isActive ? 'bg-emerald-50 dark:bg-emerald-950/60' : ''
                  }`}
                >
                  <Icon className="w-5 h-5" />
                </div>
                <span className="break-words">{label}</span>
              </>
            )}
          </NavLink>
        ))}
      </div>
    </nav>
  );
}
