import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { AppProvider, useApp } from './store/AppContext';
import { AppShell } from './components/layout/AppShell';
import { LoadingCards } from './components/ui/StateViews';
import { AuthPage } from './pages/AuthPage';
import { OnboardingPage } from './pages/OnboardingPage';
import { DashboardPage } from './pages/DashboardPage';
import { InvoicesPage } from './pages/InvoicesPage';
import { ExpensesPage } from './pages/ExpensesPage';
import { CustomersPage } from './pages/CustomersPage';
import { OffersPage } from './pages/OffersPage';
import { SettingsPage } from './pages/SettingsPage';

function AppRoutes() {
  const { t } = useTranslation();
  const { user, shop, initializing, dataReadyForUser } = useApp();

  if (initializing) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-stone-50 dark:bg-stone-950">
        <div className="text-center space-y-2">
          <div className="w-10 h-10 mx-auto rounded-2xl bg-[#0E6B57] animate-pulse" />
          <p className="text-sm font-semibold text-stone-600 dark:text-stone-400">
            {t('app.loading')}
          </p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <AuthPage />;
  }

  if (!dataReadyForUser) {
    return (
      <div className="min-h-screen bg-stone-50 dark:bg-stone-950 p-6 max-w-2xl mx-auto">
        <LoadingCards count={4} />
      </div>
    );
  }

  if (!shop) {
    return <OnboardingPage />;
  }

  return (
    <AppShell>
      <Routes>
        <Route path="/" element={<DashboardPage />} />
        <Route path="/invoices" element={<InvoicesPage />} />
        <Route path="/expenses" element={<ExpensesPage />} />
        <Route path="/customers" element={<CustomersPage />} />
        <Route path="/offers" element={<OffersPage />} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AppShell>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <AppProvider>
        <AppRoutes />
      </AppProvider>
    </BrowserRouter>
  );
}

export default App;
