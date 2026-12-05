import React, { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Plus,
  Trash2,
  Pencil,
  ChevronLeft,
  ChevronRight,
  ReceiptIndianRupee,
  AlertCircle,
} from 'lucide-react';
import { getIntlLocale } from '../i18n';
import { getExpenseSummary } from '../services/api';
import { useApp } from '../store/AppContext';
import {
  PRESET_CATEGORY_COLORS,
  type Expense,
  type ExpenseCategoryItem,
  type ExpenseMonthlySummary,
} from '../types';
import { translateApiError } from '../utils/errors';
import { formatDisplayDate, formatINR, toISODate } from '../utils/format';
import { YearReportView } from '../components/expenses/YearReportView';
import { Modal } from '../components/ui/Modal';
import { EmptyState, ErrorBanner, LoadingCards } from '../components/ui/StateViews';

function shiftMonth(ym: string, delta: number): string {
  const [y, m] = ym.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1 + delta, 1));
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}`;
}

export function ExpensesPage() {
  const { t } = useTranslation();
  const {
    expenses,
    expenseCategories,
    language,
    dataLoading,
    dataError,
    refreshAll,
    addExpense,
    editExpense,
    removeExpense,
    addCategory,
  } = useApp();

  const locale = getIntlLocale(language);

  const [viewMode, setViewMode] = useState<'month' | 'year'>('month');
  const [selectedMonth, setSelectedMonth] = useState(() => toISODate().slice(0, 7));
  const [summary, setSummary] = useState<ExpenseMonthlySummary | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [date, setDate] = useState(() => toISODate());
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [catModalOpen, setCatModalOpen] = useState(false);
  const [newCatName, setNewCatName] = useState('');
  const [newCatColor, setNewCatColor] = useState<string>(PRESET_CATEGORY_COLORS[0]);
  const [catError, setCatError] = useState<string | null>(null);
  const [catSaving, setCatSaving] = useState(false);

  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editAmount, setEditAmount] = useState('');
  const [editCategoryId, setEditCategoryId] = useState('');
  const [editDate, setEditDate] = useState('');
  const [editError, setEditError] = useState<string | null>(null);
  const [editSaving, setEditSaving] = useState(false);

  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const displayCat = (cat: ExpenseCategoryItem) =>
    cat.systemKey ? t(`categories.${cat.systemKey}`, { defaultValue: cat.name }) : cat.name;

  const displayCatById = (id: string, fallbackName: string) => {
    const found = expenseCategories.find((c) => c.id === id);
    return found ? displayCat(found) : fallbackName;
  };

  useEffect(() => {
    if (!categoryId && expenseCategories.length > 0) {
      setCategoryId(expenseCategories[0].id);
    }
  }, [expenseCategories, categoryId]);

  useEffect(() => {
    if (viewMode !== 'month') return;
    let active = true;
    getExpenseSummary(selectedMonth)
      .then((data) => {
        if (active) setSummary(data);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [selectedMonth, viewMode, expenses, refreshKey]);

  const monthExpenses = useMemo(
    () => expenses.filter((e) => e.date.startsWith(selectedMonth)),
    [expenses, selectedMonth],
  );

  const formatMonthLabel = (ym: string) => {
    const [y, m] = ym.split('-').map(Number);
    const dt = new Date(Date.UTC(y, m - 1, 15));
    return dt.toLocaleDateString(locale, {
      month: 'long',
      year: 'numeric',
      timeZone: 'Asia/Kolkata',
    });
  };

  const handleCategorySelectChange = (val: string) => {
    if (val === '__add_new__') {
      setNewCatName('');
      setNewCatColor(PRESET_CATEGORY_COLORS[0]);
      setCatError(null);
      setCatModalOpen(true);
      return;
    }
    setCategoryId(val);
  };

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newCatName.trim();
    if (trimmed.length < 1 || trimmed.length > 30) {
      setCatError(t('expenses.valCatName'));
      return;
    }
    setCatSaving(true);
    setCatError(null);
    try {
      const created = await addCategory({ name: trimmed, color: newCatColor });
      setCategoryId(created.id);
      setCatModalOpen(false);
    } catch (err) {
      setCatError(translateApiError(err, t));
    } finally {
      setCatSaving(false);
    }
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setFormError(t('expenses.valTitle'));
      return;
    }
    const parsedAmount = Number(amount);
    if (!amount || Number.isNaN(parsedAmount) || parsedAmount <= 0 || !Number.isInteger(parsedAmount)) {
      setFormError(t('expenses.valAmount'));
      return;
    }
    if (!categoryId) {
      setFormError(t('expenses.valCategory'));
      return;
    }
    if (!date) {
      setFormError(t('expenses.valDate'));
      return;
    }

    setSubmitting(true);
    setFormError(null);
    try {
      await addExpense({
        title: title.trim(),
        amount: parsedAmount,
        categoryId,
        date,
      });
      setTitle('');
      setAmount('');
      setRefreshKey((k) => k + 1);
    } catch (err) {
      setFormError(translateApiError(err, t));
    } finally {
      setSubmitting(false);
    }
  };

  const openEditModal = (exp: Expense) => {
    setEditingExpense(exp);
    setEditTitle(exp.title);
    setEditAmount(String(exp.amount));
    setEditCategoryId(exp.categoryId);
    setEditDate(exp.date);
    setEditError(null);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingExpense) return;
    if (!editTitle.trim()) {
      setEditError(t('expenses.valTitle'));
      return;
    }
    const parsedAmount = Number(editAmount);
    if (!editAmount || Number.isNaN(parsedAmount) || parsedAmount <= 0 || !Number.isInteger(parsedAmount)) {
      setEditError(t('expenses.valAmount'));
      return;
    }
    setEditSaving(true);
    setEditError(null);
    try {
      await editExpense(editingExpense.id, {
        title: editTitle.trim(),
        amount: parsedAmount,
        categoryId: editCategoryId,
        date: editDate,
      });
      setEditingExpense(null);
      setRefreshKey((k) => k + 1);
    } catch (err) {
      setEditError(translateApiError(err, t));
    } finally {
      setEditSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    setDeletingId(id);
    setActionError(null);
    try {
      await removeExpense(id);
      setRefreshKey((k) => k + 1);
    } catch (err) {
      setActionError(translateApiError(err, t));
    } finally {
      setDeletingId(null);
    }
  };

  const monthlyTotal = summary?.total ?? monthExpenses.reduce((s, e) => s + e.amount, 0);
  const prevTotal = summary?.previousMonthTotal ?? 0;
  const diff = monthlyTotal - prevTotal;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-stone-900 dark:text-stone-100">
            {t('expenses.title')}
          </h1>
          <p className="text-sm text-stone-600 dark:text-stone-400">
            {t('expenses.subtitle')}
          </p>
        </div>

        <div
          role="tablist"
          aria-label={t('expenses.title')}
          className="inline-grid grid-cols-2 gap-1 rounded-2xl bg-stone-200/70 dark:bg-stone-800 p-1 self-start sm:self-auto"
        >
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'month'}
            onClick={() => setViewMode('month')}
            className={`tap-target rounded-xl px-4 py-1.5 text-sm font-bold transition-colors ${
              viewMode === 'month'
                ? 'bg-white dark:bg-stone-900 text-stone-900 dark:text-stone-100 shadow-xs'
                : 'text-stone-600 dark:text-stone-400'
            }`}
          >
            {t('expenses.monthTab')}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'year'}
            onClick={() => setViewMode('year')}
            className={`tap-target rounded-xl px-4 py-1.5 text-sm font-bold transition-colors ${
              viewMode === 'year'
                ? 'bg-white dark:bg-stone-900 text-stone-900 dark:text-stone-100 shadow-xs'
                : 'text-stone-600 dark:text-stone-400'
            }`}
          >
            {t('expenses.yearTab')}
          </button>
        </div>
      </div>

      {dataError && <ErrorBanner message={dataError} onRetry={() => refreshAll()} />}
      {actionError && <ErrorBanner message={actionError} />}

      {viewMode === 'year' ? (
        <YearReportView refreshKey={refreshKey} />
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="flex items-center justify-between rounded-2xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 px-4 py-3">
              <button
                type="button"
                onClick={() => setSelectedMonth((m) => shiftMonth(m, -1))}
                aria-label="Previous month"
                className="tap-target inline-flex items-center justify-center rounded-xl hover:bg-stone-100 dark:hover:bg-stone-800"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <span className="text-base font-extrabold text-stone-900 dark:text-stone-100 text-center">
                {formatMonthLabel(selectedMonth)}
              </span>
              <button
                type="button"
                onClick={() => setSelectedMonth((m) => shiftMonth(m, 1))}
                aria-label="Next month"
                className="tap-target inline-flex items-center justify-center rounded-xl hover:bg-stone-100 dark:hover:bg-stone-800"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>

            <div className="rounded-2xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 px-4 py-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wide text-red-700 dark:text-red-300">
                  {t('expenses.totalSpent')}
                </p>
                <p className="text-xl font-extrabold text-red-700 dark:text-red-400">
                  {formatINR(monthlyTotal)}
                </p>
              </div>
              {prevTotal > 0 && (
                <span className="text-xs font-bold text-red-800/80 dark:text-red-300">
                  {diff >= 0 ? '+' : '−'}
                  {formatINR(Math.abs(diff))} {t('expenses.vsLastMonth')}
                </span>
              )}
            </div>
          </div>

          {summary && summary.byCategory.length > 0 && (
            <section className="rounded-2xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-4 space-y-2.5">
              <h2 className="text-sm font-extrabold text-stone-900 dark:text-stone-100">
                {t('expenses.byCategory')}
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {summary.byCategory.map((cat) => (
                  <div
                    key={cat.categoryId}
                    className="flex items-center justify-between rounded-xl bg-stone-50 dark:bg-stone-800/60 px-3 py-2 text-sm"
                  >
                    <span className="inline-flex items-center gap-2 font-semibold text-stone-800 dark:text-stone-200">
                      <span
                        className="w-3 h-3 rounded-full shrink-0"
                        style={{ backgroundColor: cat.color }}
                      />
                      {displayCatById(cat.categoryId, cat.name)}
                    </span>
                    <span className="font-bold text-stone-900 dark:text-stone-100">
                      {formatINR(cat.total)} ({cat.percent}%)
                    </span>
                  </div>
                ))}
              </div>
            </section>
          )}

          <section className="rounded-2xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-4 sm:p-5">
            <h2 className="text-base font-extrabold text-stone-900 dark:text-stone-100 mb-3">
              {t('expenses.quickAdd')}
            </h2>

            {formError && (
              <div
                role="alert"
                className="mb-3 flex items-start gap-2 rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 px-3 py-2.5 text-sm text-red-800 dark:text-red-200"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleAdd} className="grid grid-cols-1 sm:grid-cols-2 gap-3" noValidate>
              <div className="sm:col-span-2">
                <label
                  htmlFor="exp-title"
                  className="block text-xs font-bold uppercase tracking-wide text-stone-500 dark:text-stone-400 mb-1"
                >
                  {t('expenses.whatLabel')}
                </label>
                <input
                  id="exp-title"
                  type="text"
                  placeholder={t('expenses.whatPlaceholder')}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="tap-target w-full rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 px-3.5 py-2.5 text-base text-stone-900 dark:text-stone-100 placeholder:text-stone-400 focus:border-[#0E6B57] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="exp-amount"
                  className="block text-xs font-bold uppercase tracking-wide text-stone-500 dark:text-stone-400 mb-1"
                >
                  {t('expenses.amountLabel')}
                </label>
                <input
                  id="exp-amount"
                  type="number"
                  inputMode="numeric"
                  min={1}
                  step={1}
                  placeholder="4500"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="tap-target w-full rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 px-3.5 py-2.5 text-base text-stone-900 dark:text-stone-100 placeholder:text-stone-400 focus:border-[#0E6B57] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="exp-category"
                  className="block text-xs font-bold uppercase tracking-wide text-stone-500 dark:text-stone-400 mb-1"
                >
                  {t('expenses.categoryLabel')}
                </label>
                <select
                  id="exp-category"
                  value={categoryId}
                  onChange={(e) => handleCategorySelectChange(e.target.value)}
                  className="tap-target w-full rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 px-3.5 py-2.5 text-base text-stone-900 dark:text-stone-100 focus:border-[#0E6B57] focus:outline-none"
                >
                  {expenseCategories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {displayCat(cat)}
                    </option>
                  ))}
                  <option value="__add_new__">{t('expenses.addCategoryOption')}</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="exp-date"
                  className="block text-xs font-bold uppercase tracking-wide text-stone-500 dark:text-stone-400 mb-1"
                >
                  {t('expenses.dateLabel')}
                </label>
                <input
                  id="exp-date"
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="tap-target w-full rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 px-3.5 py-2.5 text-base text-stone-900 dark:text-stone-100 focus:border-[#0E6B57] focus:outline-none"
                />
              </div>

              <div className="flex items-end">
                <button
                  type="submit"
                  disabled={submitting}
                  className="tap-target w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#0E6B57] px-4 py-2.5 text-base font-bold text-white hover:bg-[#0b5646] disabled:opacity-60 transition-colors"
                >
                  <Plus className="w-4 h-4 shrink-0" />
                  {submitting ? t('common.adding') : t('expenses.addBtn')}
                </button>
              </div>
            </form>
          </section>

          <section className="space-y-3">
            <h2 className="text-base font-extrabold text-stone-900 dark:text-stone-100">
              {t('expenses.listTitle', {
                month: formatMonthLabel(selectedMonth),
                count: monthExpenses.length,
              })}
            </h2>

            {dataLoading && expenses.length === 0 ? (
              <LoadingCards count={3} />
            ) : monthExpenses.length === 0 ? (
              <EmptyState
                icon={<ReceiptIndianRupee className="w-6 h-6" />}
                title={t('expenses.emptyTitle')}
                description={t('expenses.emptyDesc')}
              />
            ) : (
              <div className="space-y-2.5">
                {monthExpenses.map((exp) => (
                  <article
                    key={exp.id}
                    className="rounded-2xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-4 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-sm sm:text-base font-bold text-stone-900 dark:text-stone-100 truncate">
                          {exp.title}
                        </h3>
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-stone-100 dark:bg-stone-800 px-2.5 py-0.5 text-xs font-semibold text-stone-700 dark:text-stone-300">
                          <span
                            className="w-2 h-2 rounded-full"
                            style={{ backgroundColor: exp.categoryColor || '#475569' }}
                          />
                          {displayCatById(exp.categoryId, exp.category)}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-stone-500 dark:text-stone-400">
                        {formatDisplayDate(exp.date, locale)}
                      </p>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <span className="text-base font-extrabold text-red-700 dark:text-red-400 mr-1">
                        −{formatINR(exp.amount)}
                      </span>
                      <button
                        type="button"
                        onClick={() => openEditModal(exp)}
                        aria-label={`${t('common.edit')} ${exp.title}`}
                        className="tap-target inline-flex items-center justify-center rounded-xl text-stone-400 hover:text-[#0E6B57] hover:bg-emerald-50 dark:hover:bg-emerald-950/40 dark:hover:text-emerald-400 transition-colors"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        disabled={deletingId === exp.id}
                        onClick={() => handleDelete(exp.id)}
                        aria-label={`${t('common.delete')} ${exp.title}`}
                        className="tap-target inline-flex items-center justify-center rounded-xl text-stone-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 dark:hover:text-red-400 disabled:opacity-50 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        </>
      )}

      <Modal
        open={catModalOpen}
        title={t('expenses.addCatTitle')}
        onClose={() => setCatModalOpen(false)}
      >
        <form onSubmit={handleCreateCategory} className="space-y-4" noValidate>
          {catError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 px-3 py-2.5 text-sm text-red-800 dark:text-red-200"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{catError}</span>
            </div>
          )}

          <div>
            <label
              htmlFor="new-cat-name"
              className="block text-sm font-semibold text-stone-700 dark:text-stone-300 mb-1.5"
            >
              {t('expenses.catNameLabel')}
            </label>
            <input
              id="new-cat-name"
              type="text"
              maxLength={30}
              placeholder={t('expenses.catNamePlaceholder')}
              value={newCatName}
              onChange={(e) => setNewCatName(e.target.value)}
              className="tap-target w-full rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 px-3.5 py-2.5 text-base text-stone-900 dark:text-stone-100 focus:border-[#0E6B57] focus:outline-none"
            />
          </div>

          <div>
            <span className="block text-sm font-semibold text-stone-700 dark:text-stone-300 mb-2">
              {t('expenses.catColorLabel')}
            </span>
            <div className="flex flex-wrap gap-2">
              {PRESET_CATEGORY_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setNewCatColor(c)}
                  aria-label={`Color ${c}`}
                  className={`w-9 h-9 rounded-full border-2 transition-transform ${
                    newCatColor === c
                      ? 'border-stone-900 dark:border-white scale-110'
                      : 'border-transparent'
                  }`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
          </div>

          <button
            type="submit"
            disabled={catSaving}
            className="tap-target w-full rounded-xl bg-[#0E6B57] px-4 py-3 text-base font-bold text-white hover:bg-[#0b5646] disabled:opacity-60 transition-colors"
          >
            {catSaving ? t('common.saving') : t('expenses.saveCatBtn')}
          </button>
        </form>
      </Modal>

      <Modal
        open={Boolean(editingExpense)}
        title={t('expenses.editTitle')}
        onClose={() => setEditingExpense(null)}
      >
        <form onSubmit={handleSaveEdit} className="space-y-4" noValidate>
          {editError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 px-3 py-2.5 text-sm text-red-800 dark:text-red-200"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{editError}</span>
            </div>
          )}

          <div>
            <label
              htmlFor="edit-exp-title"
              className="block text-sm font-semibold text-stone-700 dark:text-stone-300 mb-1.5"
            >
              {t('expenses.whatLabel')}
            </label>
            <input
              id="edit-exp-title"
              type="text"
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
              className="tap-target w-full rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 px-3.5 py-2.5 text-base text-stone-900 dark:text-stone-100 focus:border-[#0E6B57] focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="edit-exp-amount"
              className="block text-sm font-semibold text-stone-700 dark:text-stone-300 mb-1.5"
            >
              {t('expenses.amountLabel')}
            </label>
            <input
              id="edit-exp-amount"
              type="number"
              inputMode="numeric"
              min={1}
              step={1}
              value={editAmount}
              onChange={(e) => setEditAmount(e.target.value)}
              className="tap-target w-full rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 px-3.5 py-2.5 text-base text-stone-900 dark:text-stone-100 focus:border-[#0E6B57] focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="edit-exp-cat"
              className="block text-sm font-semibold text-stone-700 dark:text-stone-300 mb-1.5"
            >
              {t('expenses.categoryLabel')}
            </label>
            <select
              id="edit-exp-cat"
              value={editCategoryId}
              onChange={(e) => setEditCategoryId(e.target.value)}
              className="tap-target w-full rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 px-3.5 py-2.5 text-base text-stone-900 dark:text-stone-100 focus:border-[#0E6B57] focus:outline-none"
            >
              {expenseCategories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {displayCat(cat)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="edit-exp-date"
              className="block text-sm font-semibold text-stone-700 dark:text-stone-300 mb-1.5"
            >
              {t('expenses.dateLabel')}
            </label>
            <input
              id="edit-exp-date"
              type="date"
              value={editDate}
              onChange={(e) => setEditDate(e.target.value)}
              className="tap-target w-full rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 px-3.5 py-2.5 text-base text-stone-900 dark:text-stone-100 focus:border-[#0E6B57] focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={editSaving}
            className="tap-target w-full rounded-xl bg-[#0E6B57] px-4 py-3 text-base font-bold text-white hover:bg-[#0b5646] disabled:opacity-60 transition-colors"
          >
            {editSaving ? t('common.saving') : t('expenses.saveChanges')}
          </button>
        </form>
      </Modal>
    </div>
  );
}
