import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Plus, Users, Phone, Check, X, AlertCircle } from 'lucide-react';
import { useApp } from '../store/AppContext';
import type { CustomerGroup } from '../types';
import { translateApiError } from '../utils/errors';
import { Modal } from '../components/ui/Modal';
import { EmptyState, ErrorBanner, LoadingCards } from '../components/ui/StateViews';

const GROUPS: CustomerGroup[] = [
  "Men's wear",
  "Women's wear",
  'Kids',
  'Bridal',
  'General',
];

export function CustomersPage() {
  const { t } = useTranslation();
  const {
    customers,
    dataLoading,
    dataError,
    refreshAll,
    addCustomer,
    toggleCustomerOffers,
  } = useApp();

  const [selectedGroup, setSelectedGroup] = useState<CustomerGroup | 'All'>('All');
  const [modalOpen, setModalOpen] = useState(false);

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [group, setGroup] = useState<CustomerGroup>("Women's wear");
  const [agreedToOffers, setAgreedToOffers] = useState(true);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  const groupLabel = (g: CustomerGroup | 'All'): string => {
    switch (g) {
      case 'All':
        return t('customers.allGroups');
      case "Men's wear":
        return t('customers.groups.mens');
      case "Women's wear":
        return t('customers.groups.womens');
      case 'Kids':
        return t('customers.groups.kids');
      case 'Bridal':
        return t('customers.groups.bridal');
      case 'General':
        return t('customers.groups.general');
    }
  };

  const filtered = useMemo(() => {
    if (selectedGroup === 'All') return customers;
    return customers.filter((c) => c.group === selectedGroup);
  }, [customers, selectedGroup]);

  const openModal = () => {
    setName('');
    setPhone('');
    setGroup("Women's wear");
    setAgreedToOffers(true);
    setFormError(null);
    setModalOpen(true);
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setFormError(t('customers.valName'));
      return;
    }
    const digits = phone.replace(/\D/g, '');
    if (digits.length !== 10) {
      setFormError(t('customers.valPhone'));
      return;
    }

    setSubmitting(true);
    setFormError(null);
    try {
      await addCustomer({
        name: name.trim(),
        phone: digits,
        group,
        agreedToOffers,
      });
      setModalOpen(false);
    } catch (err) {
      setFormError(translateApiError(err, t));
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleOffer = async (id: string, nextVal: boolean) => {
    setTogglingId(id);
    try {
      await toggleCustomerOffers(id, nextVal);
    } finally {
      setTogglingId(null);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-stone-900 dark:text-stone-100">
            {t('customers.title')}
          </h1>
          <p className="text-sm text-stone-600 dark:text-stone-400">
            {t('customers.subtitle')}
          </p>
        </div>

        <button
          type="button"
          onClick={openModal}
          className="tap-target inline-flex items-center gap-1.5 rounded-xl bg-[#0E6B57] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#0b5646] shrink-0 transition-colors"
        >
          <Plus className="w-4 h-4 shrink-0" />
          {t('common.add')}
        </button>
      </div>

      {dataError && <ErrorBanner message={dataError} onRetry={() => refreshAll()} />}

      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {(['All', ...GROUPS] as const).map((g) => {
          const active = selectedGroup === g;
          return (
            <button
              key={g}
              type="button"
              onClick={() => setSelectedGroup(g)}
              className={`tap-target rounded-full px-4 py-2 text-sm font-bold whitespace-nowrap border transition-colors ${
                active
                  ? 'bg-[#0E6B57] text-white border-[#0E6B57]'
                  : 'bg-white dark:bg-stone-900 text-stone-700 dark:text-stone-300 border-stone-200 dark:border-stone-800 hover:bg-stone-100 dark:hover:bg-stone-800'
              }`}
            >
              {groupLabel(g)}
            </button>
          );
        })}
      </div>

      {dataLoading && customers.length === 0 ? (
        <LoadingCards count={4} />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<Users className="w-6 h-6" />}
          title={t('customers.emptyTitle')}
          description={
            selectedGroup === 'All'
              ? t('customers.emptyAllDesc')
              : t('customers.emptyGroupDesc', { group: groupLabel(selectedGroup) })
          }
          action={
            <button
              type="button"
              onClick={openModal}
              className="tap-target inline-flex items-center gap-1.5 rounded-xl bg-[#0E6B57] px-4 py-2.5 text-sm font-bold text-white"
            >
              <Plus className="w-4 h-4" />
              {t('customers.addBtn')}
            </button>
          }
        />
      ) : (
        <div className="space-y-2.5">
          {filtered.map((cust) => (
            <article
              key={cust.id}
              className="rounded-2xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-base font-bold text-stone-900 dark:text-stone-100">
                    {cust.name}
                  </h2>
                  <span className="rounded-full bg-stone-100 dark:bg-stone-800 px-2.5 py-0.5 text-xs font-semibold text-stone-700 dark:text-stone-300">
                    {groupLabel(cust.group)}
                  </span>
                </div>
                <p className="mt-1 inline-flex items-center gap-1.5 text-sm text-stone-600 dark:text-stone-400">
                  <Phone className="w-3.5 h-3.5" />
                  +91 {cust.phone}
                </p>
              </div>

              <button
                type="button"
                disabled={togglingId === cust.id}
                onClick={() => handleToggleOffer(cust.id, !cust.agreedToOffers)}
                className={`tap-target inline-flex items-center justify-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold transition-colors shrink-0 ${
                  cust.agreedToOffers
                    ? 'border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/50 text-[#0E6B57] dark:text-emerald-300'
                    : 'border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-stone-600 dark:text-stone-400'
                }`}
              >
                {cust.agreedToOffers ? (
                  <>
                    <Check className="w-3.5 h-3.5 shrink-0" />
                    {t('customers.offersAgreed')}
                  </>
                ) : (
                  <>
                    <X className="w-3.5 h-3.5 shrink-0" />
                    {t('customers.offersOptedOut')}
                  </>
                )}
              </button>
            </article>
          ))}
        </div>
      )}

      <Modal open={modalOpen} title={t('customers.modalTitle')} onClose={() => setModalOpen(false)}>
        <form onSubmit={handleAdd} className="space-y-4" noValidate>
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
              htmlFor="cust-name"
              className="block text-sm font-semibold text-stone-700 dark:text-stone-300 mb-1.5"
            >
              {t('customers.nameLabel')}
            </label>
            <input
              id="cust-name"
              type="text"
              placeholder={t('customers.namePlaceholder')}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="tap-target w-full rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 px-3.5 py-2.5 text-base text-stone-900 dark:text-stone-100 placeholder:text-stone-400 focus:border-[#0E6B57] focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="cust-phone"
              className="block text-sm font-semibold text-stone-700 dark:text-stone-300 mb-1.5"
            >
              {t('customers.phoneLabel')}
            </label>
            <div className="flex items-center rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 focus-within:border-[#0E6B57] overflow-hidden">
              <span className="px-3 text-sm font-bold text-stone-500 dark:text-stone-400 border-r border-stone-200 dark:border-stone-800">
                +91
              </span>
              <input
                id="cust-phone"
                type="tel"
                inputMode="numeric"
                maxLength={10}
                placeholder="9876543210"
                value={phone}
                onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                className="tap-target w-full bg-transparent px-3.5 py-2.5 text-base text-stone-900 dark:text-stone-100 placeholder:text-stone-400 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="cust-group"
              className="block text-sm font-semibold text-stone-700 dark:text-stone-300 mb-1.5"
            >
              {t('customers.groupLabel')}
            </label>
            <select
              id="cust-group"
              value={group}
              onChange={(e) => setGroup(e.target.value as CustomerGroup)}
              className="tap-target w-full rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 px-3.5 py-2.5 text-base text-stone-900 dark:text-stone-100 focus:border-[#0E6B57] focus:outline-none"
            >
              {GROUPS.map((g) => (
                <option key={g} value={g}>
                  {groupLabel(g)}
                </option>
              ))}
            </select>
          </div>

          <label className="tap-target flex items-center gap-3 rounded-xl border border-stone-200 dark:border-stone-800 px-3.5 py-3 cursor-pointer">
            <input
              type="checkbox"
              checked={agreedToOffers}
              onChange={(e) => setAgreedToOffers(e.target.checked)}
              className="h-5 w-5 rounded accent-[#0E6B57] shrink-0"
            />
            <span className="text-sm font-semibold text-stone-800 dark:text-stone-200">
              {t('customers.consentLabel')}
            </span>
          </label>

          <button
            type="submit"
            disabled={submitting}
            className="tap-target w-full rounded-xl bg-[#0E6B57] px-4 py-3 text-base font-bold text-white hover:bg-[#0b5646] disabled:opacity-60 transition-colors"
          >
            {submitting ? t('common.saving') : t('customers.saveBtn')}
          </button>
        </form>
      </Modal>
    </div>
  );
}
