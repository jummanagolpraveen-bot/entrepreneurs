import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ChevronLeft, ChevronRight, TrendingDown, TrendingUp } from 'lucide-react';
import { getIntlLocale } from '../../i18n';
import { getYearlyReport } from '../../services/api';
import { useApp } from '../../store/AppContext';
import type { YearlyReport } from '../../types';
import { translateApiError } from '../../utils/errors';
import { formatINR } from '../../utils/format';
import { ErrorBanner, LoadingCards } from '../ui/StateViews';

export function YearReportView({ refreshKey }: { refreshKey: number }) {
  const { t } = useTranslation();
  const { language, expenseCategories } = useApp();
  const locale = getIntlLocale(language);

  const [year, setYear] = useState(() => String(new Date().getFullYear()));
  const [report, setReport] = useState<YearlyReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    getYearlyReport(year)
      .then((data) => {
        if (active) setReport(data);
      })
      .catch((err) => {
        if (active) setError(translateApiError(err, t));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [year, refreshKey, t]);

  const formatMonthShort = (ym: string) => {
    const [y, m] = ym.split('-').map(Number);
    const dt = new Date(Date.UTC(y, m - 1, 15));
    return dt.toLocaleDateString(locale, { month: 'short', timeZone: 'Asia/Kolkata' });
  };

  const translateCat = (categoryId: string, fallbackName: string) => {
    const found = expenseCategories.find((c) => c.id === categoryId);
    if (found?.systemKey) {
      return t(`categories.${found.systemKey}`, { defaultValue: fallbackName });
    }
    return fallbackName;
  };

  if (loading && !report) {
    return <LoadingCards count={3} />;
  }

  if (error) {
    return <ErrorBanner message={error} />;
  }

  if (!report) return null;

  const maxOut = Math.max(1, ...report.months.map((m) => m.moneyOut));
  const yearDiff = report.totals.moneyOut - report.previousYearMoneyOut;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between rounded-2xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 px-4 py-3">
        <button
          type="button"
          onClick={() => setYear((y) => String(Number(y) - 1))}
          aria-label="Previous year"
          className="tap-target inline-flex items-center justify-center rounded-xl hover:bg-stone-100 dark:hover:bg-stone-800"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>
        <span className="text-base font-extrabold text-stone-900 dark:text-stone-100">
          {report.year}
        </span>
        <button
          type="button"
          onClick={() => setYear((y) => String(Number(y) + 1))}
          aria-label="Next year"
          className="tap-target inline-flex items-center justify-center rounded-xl hover:bg-stone-100 dark:hover:bg-stone-800"
        >
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-2xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-4">
          <p className="text-xs font-bold uppercase tracking-wide text-stone-500 dark:text-stone-400">
            {t('expenses.year.moneyIn')}
          </p>
          <p className="mt-1.5 text-xl font-extrabold text-[#0E6B57] dark:text-emerald-400">
            {formatINR(report.totals.moneyIn)}
          </p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-4">
          <p className="text-xs font-bold uppercase tracking-wide text-stone-500 dark:text-stone-400">
            {t('expenses.year.moneyOut')}
          </p>
          <p className="mt-1.5 text-xl font-extrabold text-red-700 dark:text-red-400">
            {formatINR(report.totals.moneyOut)}
          </p>
          {report.previousYearMoneyOut > 0 && (
            <p className="mt-1 text-xs text-stone-500 dark:text-stone-400">
              {yearDiff >= 0 ? '+' : '−'}
              {formatINR(Math.abs(yearDiff))} ({Number(report.year) - 1})
            </p>
          )}
        </div>

        <div className="rounded-2xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-4">
          <p className="text-xs font-bold uppercase tracking-wide text-stone-500 dark:text-stone-400">
            {t('expenses.year.avgPerMonth')}
          </p>
          <p className="mt-1.5 text-xl font-extrabold text-stone-900 dark:text-stone-100">
            {formatINR(report.totals.avgMonthlyOut)}
          </p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-4">
          <p className="text-xs font-bold uppercase tracking-wide text-stone-500 dark:text-stone-400">
            {t('expenses.year.highestMonth')}
          </p>
          <p className="mt-1.5 text-xl font-extrabold text-amber-700 dark:text-amber-400">
            {report.totals.highestOutMonth
              ? formatMonthShort(report.totals.highestOutMonth)
              : '—'}
          </p>
        </div>
      </div>

      <section className="rounded-2xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-4 sm:p-5">
        <h2 className="text-base font-extrabold text-stone-900 dark:text-stone-100 mb-3">
          {t('expenses.year.monthlySpending', { year: report.year })}
        </h2>
        <div className="w-full overflow-x-auto">
          <svg
            viewBox="0 0 600 180"
            className="w-full min-w-[460px] h-44"
            role="img"
            aria-label={`${t('expenses.year.monthlySpending', { year: report.year })}: ${formatINR(report.totals.moneyOut)}`}
          >
            <title>{t('expenses.year.monthlySpending', { year: report.year })}</title>
            {report.months.map((row, idx) => {
              const barHeight = Math.round((row.moneyOut / maxOut) * 120);
              const x = idx * 48 + 18;
              const y = 140 - barHeight;
              const isHighest = row.month === report.totals.highestOutMonth && row.moneyOut > 0;
              return (
                <g key={row.month}>
                  <title>
                    {formatMonthShort(row.month)}: {formatINR(row.moneyOut)}
                  </title>
                  <rect
                    x={x}
                    y={y}
                    width={30}
                    height={Math.max(2, barHeight)}
                    rx={6}
                    className={
                      isHighest
                        ? 'fill-red-700 dark:fill-red-400'
                        : 'fill-red-400/80 dark:fill-red-600/80'
                    }
                  />
                  <text
                    x={x + 15}
                    y={162}
                    textAnchor="middle"
                    className="fill-stone-600 dark:fill-stone-400 text-[11px] font-semibold"
                  >
                    {formatMonthShort(row.month)}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      </section>

      <section className="rounded-2xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 overflow-hidden">
        <div className="px-4 py-3 border-b border-stone-200 dark:border-stone-800 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-extrabold text-stone-900 dark:text-stone-100">
            {t('expenses.year.breakdown')}
          </h2>
          <span
            className={`inline-flex items-center gap-1 text-sm font-extrabold ${
              report.totals.net >= 0
                ? 'text-[#0E6B57] dark:text-emerald-400'
                : 'text-red-700 dark:text-red-400'
            }`}
          >
            {report.totals.net >= 0 ? (
              <TrendingUp className="w-4 h-4" />
            ) : (
              <TrendingDown className="w-4 h-4" />
            )}
            {t('expenses.year.net')}: {formatINR(report.totals.net)}
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-stone-50 dark:bg-stone-800/60 text-xs font-bold uppercase text-stone-500 dark:text-stone-400">
              <tr>
                <th className="px-4 py-2.5">{t('expenses.year.monthCol')}</th>
                <th className="px-4 py-2.5 text-right">{t('expenses.year.moneyIn')}</th>
                <th className="px-4 py-2.5 text-right">{t('expenses.year.moneyOut')}</th>
                <th className="px-4 py-2.5 text-right">{t('expenses.year.net')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-200 dark:divide-stone-800">
              {report.months.map((row) => (
                <tr key={row.month}>
                  <td className="px-4 py-2.5 font-semibold text-stone-800 dark:text-stone-200">
                    {formatMonthShort(row.month)}
                  </td>
                  <td className="px-4 py-2.5 text-right font-semibold text-[#0E6B57] dark:text-emerald-400">
                    {formatINR(row.moneyIn)}
                  </td>
                  <td className="px-4 py-2.5 text-right font-semibold text-red-700 dark:text-red-400">
                    {formatINR(row.moneyOut)}
                  </td>
                  <td
                    className={`px-4 py-2.5 text-right font-bold ${
                      row.net >= 0
                        ? 'text-[#0E6B57] dark:text-emerald-400'
                        : 'text-red-700 dark:text-red-400'
                    }`}
                  >
                    {formatINR(row.net)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {report.byCategory.length > 0 && (
        <section className="rounded-2xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-4 sm:p-5 space-y-3">
          <h2 className="text-base font-extrabold text-stone-900 dark:text-stone-100">
            {t('expenses.year.categoryTotals', { year: report.year })}
          </h2>
          <div className="space-y-2.5">
            {report.byCategory.map((cat) => (
              <div key={cat.categoryId} className="space-y-1">
                <div className="flex items-center justify-between text-sm">
                  <span className="inline-flex items-center gap-2 font-semibold text-stone-800 dark:text-stone-200">
                    <span
                      className="w-3 h-3 rounded-full shrink-0"
                      style={{ backgroundColor: cat.color }}
                    />
                    {translateCat(cat.categoryId, cat.name)}
                  </span>
                  <span className="font-bold text-stone-900 dark:text-stone-100">
                    {formatINR(cat.total)} ({cat.percent}%)
                  </span>
                </div>
                <div className="h-2 rounded-full bg-stone-100 dark:bg-stone-800 overflow-hidden">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${Math.min(100, cat.percent)}%`,
                      backgroundColor: cat.color,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
