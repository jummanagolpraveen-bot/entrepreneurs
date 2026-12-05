import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Wallet,
  Clock,
  TrendingDown,
  MessageCircle,
  CheckCircle2,
  ArrowRight,
  AlertCircle,
} from 'lucide-react';
import { getIntlLocale } from '../i18n';
import { useApp } from '../store/AppContext';
import {
  calculateCashInHand,
  calculateRunwayMonths,
  calculateSpentThisMonth,
  calculateWaitingToReceive,
  isInvoiceOverdue,
} from '../utils/business';
import { translateApiError } from '../utils/errors';
import { daysOverdue, formatDisplayDate, formatINR } from '../utils/format';
import { buildInvoiceReminderLink } from '../utils/whatsapp';
import { RunwayBar } from '../components/ui/RunwayBar';
import { EmptyState, ErrorBanner, LoadingCards } from '../components/ui/StateViews';
import { StatusBadge } from '../components/ui/StatusBadge';

export function DashboardPage() {
  const { t } = useTranslation();
  const { shop, invoices, expenses, language, dataLoading, dataError, refreshAll, payInvoice } =
    useApp();
  const [payingId, setPayingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const locale = getIntlLocale(language);

  if (dataLoading && invoices.length === 0 && expenses.length === 0) {
    return (
      <div className="space-y-4">
        <div className="h-44 rounded-3xl bg-stone-200 dark:bg-stone-800 animate-pulse" />
        <LoadingCards count={3} />
      </div>
    );
  }

  const openingBalance = shop?.openingBalance ?? 0;
  const cashInHand = calculateCashInHand(openingBalance, invoices, expenses);
  const waitingToReceive = calculateWaitingToReceive(invoices);
  const spentThisMonth = calculateSpentThisMonth(expenses);
  const runwayMonths = calculateRunwayMonths(cashInHand, spentThisMonth);

  const overdueInvoices = invoices
    .filter((inv) => isInvoiceOverdue(inv))
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate));

  const runwayDisplay =
    runwayMonths === null
      ? '—'
      : runwayMonths >= 10
        ? `${Math.round(runwayMonths)}`
        : runwayMonths.toFixed(1).replace(/\.0$/, '');

  const unitLabel =
    runwayDisplay === '1' ? t('dashboard.monthSingular') : t('dashboard.monthPlural');

  const handleMarkPaid = async (invoiceId: string) => {
    setPayingId(invoiceId);
    setActionError(null);
    try {
      await payInvoice(invoiceId);
    } catch (err) {
      setActionError(translateApiError(err, t));
    } finally {
      setPayingId(null);
    }
  };

  return (
    <div className="space-y-6">
      {dataError && <ErrorBanner message={dataError} onRetry={() => refreshAll()} />}
      {actionError && <ErrorBanner message={actionError} />}

      {/* Hero Runway Card */}
      <section className="rounded-3xl bg-[#0E6B57] text-white p-6 shadow-md">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-emerald-100/90">
              {t('dashboard.runwayLabel')}
            </p>
            <h1 className="mt-1.5 text-2xl sm:text-4xl font-extrabold tracking-tight leading-snug">
              {t('dashboard.runwayHero', { count: runwayDisplay, unit: unitLabel })}
            </h1>
            <p className="mt-1.5 text-sm text-emerald-100/90">
              {runwayMonths === null
                ? t('dashboard.noExpensesYet')
                : t('dashboard.basedOnSpent', { amount: formatINR(spentThisMonth) })}
            </p>
          </div>
        </div>

        <RunwayBar months={runwayMonths} />
      </section>

      {/* 3 Key Metric Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="rounded-2xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold uppercase tracking-wide text-stone-500 dark:text-stone-400">
              {t('dashboard.cashInHand')}
            </span>
            <span className="w-8 h-8 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-[#0E6B57] dark:text-emerald-400 flex items-center justify-center shrink-0">
              <Wallet className="w-4 h-4" />
            </span>
          </div>
          <p
            className={`mt-2 text-2xl font-extrabold ${
              cashInHand >= 0
                ? 'text-[#0E6B57] dark:text-emerald-400'
                : 'text-red-600 dark:text-red-400'
            }`}
          >
            {formatINR(cashInHand)}
          </p>
          <p className="mt-1 text-xs text-stone-500 dark:text-stone-400">
            {t('dashboard.cashFormula')}
          </p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold uppercase tracking-wide text-stone-500 dark:text-stone-400">
              {t('dashboard.waitingToReceive')}
            </span>
            <span className="w-8 h-8 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400 flex items-center justify-center shrink-0">
              <Clock className="w-4 h-4" />
            </span>
          </div>
          <p className="mt-2 text-2xl font-extrabold text-amber-700 dark:text-amber-400">
            {formatINR(waitingToReceive)}
          </p>
          <p className="mt-1 text-xs text-stone-500 dark:text-stone-400">
            {t('dashboard.unpaidCount', {
              count: invoices.filter((i) => i.status === 'unpaid').length,
            })}
          </p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold uppercase tracking-wide text-stone-500 dark:text-stone-400">
              {t('dashboard.spentThisMonth')}
            </span>
            <span className="w-8 h-8 rounded-xl bg-red-50 dark:bg-red-950/60 text-red-700 dark:text-red-400 flex items-center justify-center shrink-0">
              <TrendingDown className="w-4 h-4" />
            </span>
          </div>
          <p className="mt-2 text-2xl font-extrabold text-red-700 dark:text-red-400">
            {formatINR(spentThisMonth)}
          </p>
          <p className="mt-1 text-xs text-stone-500 dark:text-stone-400">
            {t('dashboard.currentMonthTotal')}
          </p>
        </div>
      </section>

      {/* Overdue: collect this first */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400 shrink-0" />
            <h2 className="text-lg font-extrabold text-stone-900 dark:text-stone-100">
              {t('dashboard.overdueTitle')}
            </h2>
          </div>
          <Link
            to="/invoices"
            className="tap-target inline-flex items-center gap-1 text-sm font-bold text-[#0E6B57] dark:text-emerald-400 hover:underline px-2"
          >
            {t('dashboard.allInvoices')}
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {overdueInvoices.length === 0 ? (
          <EmptyState
            icon={<CheckCircle2 className="w-6 h-6 text-[#0E6B57] dark:text-emerald-400" />}
            title={t('dashboard.noOverdueTitle')}
            description={t('dashboard.noOverdueDesc')}
          />
        ) : (
          <div className="space-y-3">
            {overdueInvoices.map((inv) => {
              const overdueDays = daysOverdue(inv.dueDate);
              return (
                <article
                  key={inv.id}
                  className="rounded-2xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-bold text-stone-900 dark:text-stone-100">
                        {inv.customerName}
                      </h3>
                      <StatusBadge
                        variant="overdue"
                        label={t('dashboard.daysOverdue', { days: overdueDays })}
                      />
                    </div>
                    <p className="mt-1 text-lg font-extrabold text-red-700 dark:text-red-400">
                      {formatINR(inv.amount)}
                    </p>
                    <p className="text-xs text-stone-500 dark:text-stone-400">
                      {t('dashboard.dueOn', {
                        date: formatDisplayDate(inv.dueDate, locale),
                      })}
                      {inv.note ? ` · ${inv.note}` : ''}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <a
                      href={buildInvoiceReminderLink(
                        inv,
                        shop?.name ?? t('app.myShop'),
                        t,
                        locale,
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="tap-target flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 rounded-xl border border-emerald-700/30 dark:border-emerald-500/30 bg-emerald-50 dark:bg-emerald-950/50 px-3.5 py-2.5 text-sm font-bold text-[#0E6B57] dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-950/80 transition-colors"
                    >
                      <MessageCircle className="w-4 h-4 shrink-0" />
                      {t('dashboard.remind')}
                    </a>
                    <button
                      type="button"
                      disabled={payingId === inv.id}
                      onClick={() => handleMarkPaid(inv.id)}
                      className="tap-target flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#0E6B57] px-3.5 py-2.5 text-sm font-bold text-white hover:bg-[#0b5646] disabled:opacity-60 transition-colors"
                    >
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      {payingId === inv.id ? t('common.saving') : t('dashboard.markPaid')}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
