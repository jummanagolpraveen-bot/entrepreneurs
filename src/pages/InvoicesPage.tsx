import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Plus,
  MessageCircle,
  CheckCircle2,
  FileText,
  AlertCircle,
} from 'lucide-react';
import { getIntlLocale } from '../i18n';
import { useApp } from '../store/AppContext';
import { isInvoiceOverdue } from '../utils/business';
import { translateApiError } from '../utils/errors';
import { daysOverdue, formatDisplayDate, formatINR, toISODate } from '../utils/format';
import { buildInvoiceReminderLink } from '../utils/whatsapp';
import { Modal } from '../components/ui/Modal';
import { StatusBadge } from '../components/ui/StatusBadge';
import { EmptyState, ErrorBanner, LoadingCards } from '../components/ui/StateViews';

type InvoiceFilter = 'all' | 'unpaid' | 'overdue' | 'paid';

export function InvoicesPage() {
  const { t } = useTranslation();
  const {
    shop,
    invoices,
    customers,
    language,
    dataLoading,
    dataError,
    refreshAll,
    addInvoice,
    payInvoice,
  } = useApp();

  const locale = getIntlLocale(language);

  const [filter, setFilter] = useState<InvoiceFilter>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [payingId, setPayingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const [customerId, setCustomerId] = useState('');
  const [amount, setAmount] = useState('');
  const [dueDate, setDueDate] = useState(() => {
    const dt = new Date();
    dt.setDate(dt.getDate() + 7);
    return toISODate(dt);
  });
  const [note, setNote] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const counts = useMemo(() => {
    const overdue = invoices.filter((i) => isInvoiceOverdue(i)).length;
    const unpaid = invoices.filter((i) => i.status === 'unpaid').length;
    const paid = invoices.filter((i) => i.status === 'paid').length;
    return { all: invoices.length, unpaid, overdue, paid };
  }, [invoices]);

  const filtered = useMemo(() => {
    switch (filter) {
      case 'unpaid':
        return invoices.filter((i) => i.status === 'unpaid');
      case 'overdue':
        return invoices.filter((i) => isInvoiceOverdue(i));
      case 'paid':
        return invoices.filter((i) => i.status === 'paid');
      default:
        return invoices;
    }
  }, [invoices, filter]);

  const openModal = () => {
    setCustomerId(customers[0]?.id ?? '');
    setAmount('');
    setNote('');
    setFormError(null);
    setModalOpen(true);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerId) {
      setFormError(t('invoices.valCustomer'));
      return;
    }
    const parsedAmount = Number(amount);
    if (!amount || Number.isNaN(parsedAmount) || parsedAmount <= 0 || !Number.isInteger(parsedAmount)) {
      setFormError(t('invoices.valAmount'));
      return;
    }
    if (!dueDate) {
      setFormError(t('invoices.valDueDate'));
      return;
    }

    setSubmitting(true);
    setFormError(null);
    try {
      await addInvoice({
        customerId,
        amount: parsedAmount,
        dueDate,
        note: note.trim() || undefined,
      });
      setModalOpen(false);
    } catch (err) {
      setFormError(translateApiError(err, t));
    } finally {
      setSubmitting(false);
    }
  };

  const handleMarkPaid = async (id: string) => {
    setPayingId(id);
    setActionError(null);
    try {
      await payInvoice(id);
    } catch (err) {
      setActionError(translateApiError(err, t));
    } finally {
      setPayingId(null);
    }
  };

  const filters: { key: InvoiceFilter; label: string; count: number }[] = [
    { key: 'all', label: t('invoices.filters.all'), count: counts.all },
    { key: 'unpaid', label: t('invoices.filters.unpaid'), count: counts.unpaid },
    { key: 'overdue', label: t('invoices.filters.overdue'), count: counts.overdue },
    { key: 'paid', label: t('invoices.filters.paid'), count: counts.paid },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-stone-900 dark:text-stone-100">
            {t('invoices.title')}
          </h1>
          <p className="text-sm text-stone-600 dark:text-stone-400">
            {t('invoices.subtitle')}
          </p>
        </div>

        <button
          type="button"
          onClick={openModal}
          className="tap-target inline-flex items-center gap-1.5 rounded-xl bg-[#0E6B57] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#0b5646] shrink-0 transition-colors"
        >
          <Plus className="w-4 h-4 shrink-0" />
          {t('invoices.newBill')}
        </button>
      </div>

      {dataError && <ErrorBanner message={dataError} onRetry={() => refreshAll()} />}
      {actionError && <ErrorBanner message={actionError} />}

      <div
        role="tablist"
        aria-label={t('invoices.title')}
        className="flex items-center gap-2 overflow-x-auto pb-1"
      >
        {filters.map((f) => {
          const active = filter === f.key;
          return (
            <button
              key={f.key}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setFilter(f.key)}
              className={`tap-target inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-bold whitespace-nowrap border transition-colors ${
                active
                  ? 'bg-[#0E6B57] text-white border-[#0E6B57]'
                  : 'bg-white dark:bg-stone-900 text-stone-700 dark:text-stone-300 border-stone-200 dark:border-stone-800 hover:bg-stone-100 dark:hover:bg-stone-800'
              }`}
            >
              <span>{f.label}</span>
              <span
                className={`rounded-full px-1.5 py-0.5 text-xs ${
                  active
                    ? 'bg-white/20 text-white'
                    : 'bg-stone-100 dark:bg-stone-800 text-stone-600 dark:text-stone-400'
                }`}
              >
                {f.count}
              </span>
            </button>
          );
        })}
      </div>

      {dataLoading && invoices.length === 0 ? (
        <LoadingCards count={4} />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<FileText className="w-6 h-6" />}
          title={
            filter === 'all'
              ? t('invoices.emptyAllTitle')
              : t('invoices.emptyFilteredTitle', { filter: t(`invoices.filters.${filter}`) })
          }
          description={
            filter === 'all'
              ? t('invoices.emptyAllDesc')
              : t('invoices.emptyFilteredDesc')
          }
          action={
            filter === 'all' ? (
              <button
                type="button"
                onClick={openModal}
                className="tap-target inline-flex items-center gap-1.5 rounded-xl bg-[#0E6B57] px-4 py-2.5 text-sm font-bold text-white"
              >
                <Plus className="w-4 h-4" />
                {t('invoices.newBill')}
              </button>
            ) : undefined
          }
        />
      ) : (
        <div className="space-y-3">
          {filtered.map((inv) => {
            const overdue = isInvoiceOverdue(inv);
            const overdueDays = daysOverdue(inv.dueDate);
            const badgeVariant = inv.status === 'paid' ? 'paid' : overdue ? 'overdue' : 'due';
            const badgeLabel =
              inv.status === 'paid'
                ? t('invoices.statusPaid')
                : overdue
                  ? t('dashboard.daysOverdue', { days: overdueDays })
                  : t('invoices.statusDue');

            return (
              <article
                key={inv.id}
                className="rounded-2xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-base font-bold text-stone-900 dark:text-stone-100">
                      {inv.customerName}
                    </h2>
                    <StatusBadge variant={badgeVariant} label={badgeLabel} />
                  </div>

                  <p
                    className={`mt-1 text-lg font-extrabold ${
                      inv.status === 'paid'
                        ? 'text-[#0E6B57] dark:text-emerald-400'
                        : overdue
                          ? 'text-red-700 dark:text-red-400'
                          : 'text-amber-700 dark:text-amber-400'
                    }`}
                  >
                    {formatINR(inv.amount)}
                  </p>

                  <p className="text-xs text-stone-500 dark:text-stone-400">
                    {inv.status === 'paid' && inv.paidAt
                      ? t('invoices.paidOn', { date: formatDisplayDate(inv.paidAt, locale) })
                      : t('dashboard.dueOn', { date: formatDisplayDate(inv.dueDate, locale) })}
                    {inv.note ? ` · ${inv.note}` : ''}
                  </p>
                </div>

                {inv.status === 'unpaid' && (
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
                      {t('invoices.whatsapp')}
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
                )}
              </article>
            );
          })}
        </div>
      )}

      <Modal open={modalOpen} title={t('invoices.createTitle')} onClose={() => setModalOpen(false)}>
        {customers.length === 0 ? (
          <p className="text-sm text-stone-600 dark:text-stone-400">
            {t('invoices.needCustomer')}
          </p>
        ) : (
          <form onSubmit={handleCreate} className="space-y-4" noValidate>
            {formError && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 px-3 py-2.5 text-sm text-red-800 dark:text-red-200"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{formError}</span>
              </div>
            )}

            <div>
              <label
                htmlFor="inv-customer"
                className="block text-sm font-semibold text-stone-700 dark:text-stone-300 mb-1.5"
              >
                {t('invoices.customerLabel')}
              </label>
              <select
                id="inv-customer"
                value={customerId}
                onChange={(e) => setCustomerId(e.target.value)}
                className="tap-target w-full rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 px-3.5 py-2.5 text-base text-stone-900 dark:text-stone-100 focus:border-[#0E6B57] focus:outline-none"
              >
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.phone})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="inv-amount"
                className="block text-sm font-semibold text-stone-700 dark:text-stone-300 mb-1.5"
              >
                {t('invoices.amountLabel')}
              </label>
              <input
                id="inv-amount"
                type="number"
                inputMode="numeric"
                min={1}
                step={1}
                placeholder="12500"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="tap-target w-full rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 px-3.5 py-2.5 text-base text-stone-900 dark:text-stone-100 placeholder:text-stone-400 focus:border-[#0E6B57] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="inv-due"
                className="block text-sm font-semibold text-stone-700 dark:text-stone-300 mb-1.5"
              >
                {t('invoices.dueDateLabel')}
              </label>
              <input
                id="inv-due"
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="tap-target w-full rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 px-3.5 py-2.5 text-base text-stone-900 dark:text-stone-100 focus:border-[#0E6B57] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="inv-note"
                className="block text-sm font-semibold text-stone-700 dark:text-stone-300 mb-1.5"
              >
                {t('invoices.noteLabel')}
              </label>
              <input
                id="inv-note"
                type="text"
                placeholder={t('invoices.notePlaceholder')}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className="tap-target w-full rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 px-3.5 py-2.5 text-base text-stone-900 dark:text-stone-100 placeholder:text-stone-400 focus:border-[#0E6B57] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="tap-target w-full rounded-xl bg-[#0E6B57] px-4 py-3 text-base font-bold text-white hover:bg-[#0b5646] disabled:opacity-60 transition-colors"
            >
              {submitting ? t('invoices.savingBtn') : t('invoices.saveBtn')}
            </button>
          </form>
        )}
      </Modal>
    </div>
  );
}
