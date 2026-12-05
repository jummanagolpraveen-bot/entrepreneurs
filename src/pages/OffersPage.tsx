import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Megaphone,
  MessageCircle,
  Info,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { getIntlLocale } from '../i18n';
import { useApp } from '../store/AppContext';
import type { Customer, CustomerGroup } from '../types';
import { getOfferEligibility } from '../utils/business';
import { translateApiError } from '../utils/errors';
import { formatDisplayDate } from '../utils/format';
import { buildOfferWhatsAppLink, formatOfferMessage } from '../utils/whatsapp';
import { EmptyState, ErrorBanner, LoadingCards } from '../components/ui/StateViews';

const GROUP_OPTIONS: (CustomerGroup | 'All')[] = [
  'All',
  "Women's wear",
  "Men's wear",
  'Kids',
  'Bridal',
  'General',
];

export function OffersPage() {
  const { t } = useTranslation();
  const {
    shop,
    customers,
    offerLogs,
    language,
    dataLoading,
    dataError,
    refreshAll,
    recordOfferSent,
  } = useApp();

  const locale = getIntlLocale(language);

  const [selectedGroup, setSelectedGroup] = useState<CustomerGroup | 'All'>('All');
  const [offerText, setOfferText] = useState(() =>
    t('offers.defaultTemplate', { shop: shop?.name ?? t('app.myShop') }),
  );
  const [sendingId, setSendingId] = useState<string | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);

  useEffect(() => {
    setOfferText(t('offers.defaultTemplate', { shop: shop?.name ?? t('app.myShop') }));
  }, [language, shop?.name, t]);

  const groupLabel = (g: CustomerGroup | 'All'): string => {
    switch (g) {
      case 'All':
        return t('offers.allGroups');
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

  const { eligible, skippedNotOptedIn, skippedCooldown, lastMessagedMap } = useMemo(
    () => getOfferEligibility(customers, offerLogs, selectedGroup),
    [customers, offerLogs, selectedGroup],
  );

  const totalSkipped = skippedNotOptedIn + skippedCooldown;
  const previewCustomerName = eligible[0]?.name ?? 'Priya';
  const livePreview = offerText.trim()
    ? formatOfferMessage(offerText, t, previewCustomerName)
    : `${t('offers.greeting', { name: previewCustomerName })}\n...\n\n${t('offers.stopFooter')}`;

  const handleSendWhatsApp = async (customer: Customer) => {
    if (!offerText.trim()) {
      setValidationError(t('offers.valMessage'));
      return;
    }
    setValidationError(null);
    setSendingId(customer.id);

    const url = buildOfferWhatsAppLink(customer, offerText, t);
    window.open(url, '_blank', 'noopener,noreferrer');

    try {
      await recordOfferSent({
        customerId: customer.id,
        customerName: customer.name,
        group: selectedGroup,
        message: formatOfferMessage(offerText, t, customer.name),
      });
    } catch (err) {
      setValidationError(translateApiError(err, t));
    } finally {
      setSendingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-stone-900 dark:text-stone-100">
          {t('offers.title')}
        </h1>
        <p className="text-sm text-stone-600 dark:text-stone-400">
          {t('offers.subtitle')}
        </p>
      </div>

      {dataError && <ErrorBanner message={dataError} onRetry={() => refreshAll()} />}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <section className="rounded-2xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-4 sm:p-5 space-y-4">
          <div>
            <label
              htmlFor="offer-group"
              className="block text-sm font-bold text-stone-800 dark:text-stone-200 mb-1.5"
            >
              {t('offers.step1')}
            </label>
            <select
              id="offer-group"
              value={selectedGroup}
              onChange={(e) => setSelectedGroup(e.target.value as CustomerGroup | 'All')}
              className="tap-target w-full rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 px-3.5 py-2.5 text-base text-stone-900 dark:text-stone-100 focus:border-[#0E6B57] focus:outline-none"
            >
              {GROUP_OPTIONS.map((g) => (
                <option key={g} value={g}>
                  {groupLabel(g)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="offer-message"
              className="block text-sm font-bold text-stone-800 dark:text-stone-200 mb-1.5"
            >
              {t('offers.step2')}
            </label>
            <textarea
              id="offer-message"
              rows={4}
              placeholder={t('offers.messagePlaceholder')}
              value={offerText}
              onChange={(e) => {
                setOfferText(e.target.value);
                if (validationError) setValidationError(null);
              }}
              className="w-full rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 px-3.5 py-2.5 text-base text-stone-900 dark:text-stone-100 placeholder:text-stone-400 focus:border-[#0E6B57] focus:outline-none"
            />
            <p className="mt-1 text-xs text-stone-500 dark:text-stone-400">
              {t('offers.stopNote', { footer: t('offers.stopFooter') })}
            </p>
          </div>

          {validationError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 px-3 py-2.5 text-sm text-red-800 dark:text-red-200"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{validationError}</span>
            </div>
          )}
        </section>

        <section className="rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/60 p-4 sm:p-5 flex flex-col justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#0E6B57] dark:text-emerald-400 mb-2">
              {t('offers.previewLabel')}
            </p>
            <div className="rounded-2xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-4 shadow-xs">
              <pre className="whitespace-pre-wrap font-sans text-sm text-stone-800 dark:text-stone-200 leading-relaxed">
                {livePreview}
              </pre>
            </div>
          </div>
          <p className="mt-3 text-xs text-stone-600 dark:text-stone-400">
            {t('offers.previewHint')}
          </p>
        </section>
      </div>

      {totalSkipped > 0 && (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-200 dark:border-amber-900/60 bg-amber-50 dark:bg-amber-950/40 p-4 text-amber-950 dark:text-amber-200">
          <Info className="w-5 h-5 shrink-0 mt-0.5 text-amber-700 dark:text-amber-400" />
          <div className="text-sm">
            <p className="font-bold">
              {t('offers.skippedTitle', { count: totalSkipped })}
            </p>
            <p className="mt-0.5 opacity-90">
              {skippedNotOptedIn > 0 && (
                <span>{t('offers.skippedNoConsent', { count: skippedNotOptedIn })}</span>
              )}
              {skippedNotOptedIn > 0 && skippedCooldown > 0 && <span> · </span>}
              {skippedCooldown > 0 && (
                <span>{t('offers.skippedCooldown', { count: skippedCooldown })}</span>
              )}
            </p>
          </div>
        </div>
      )}

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-extrabold text-stone-900 dark:text-stone-100">
            {t('offers.readyTitle', { count: eligible.length })}
          </h2>
        </div>

        {dataLoading && customers.length === 0 ? (
          <LoadingCards count={3} />
        ) : eligible.length === 0 ? (
          <EmptyState
            icon={<Megaphone className="w-6 h-6" />}
            title={t('offers.emptyTitle')}
            description={
              totalSkipped > 0
                ? t('offers.emptySkippedDesc')
                : t('offers.emptyNoCustomersDesc')
            }
          />
        ) : (
          <div className="space-y-2.5">
            {eligible.map((cust) => {
              const lastSent = lastMessagedMap[cust.id];
              return (
                <article
                  key={cust.id}
                  className="rounded-2xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-bold text-stone-900 dark:text-stone-100">
                        {cust.name}
                      </h3>
                      <span className="rounded-full bg-stone-100 dark:bg-stone-800 px-2.5 py-0.5 text-xs font-semibold text-stone-600 dark:text-stone-300">
                        {groupLabel(cust.group)}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-stone-500 dark:text-stone-400">
                      +91 {cust.phone}
                      {lastSent
                        ? ` · ${t('offers.lastOffer', {
                            date: formatDisplayDate(lastSent, locale),
                          })}`
                        : ` · ${t('offers.neverMessaged')}`}
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled={sendingId === cust.id}
                    onClick={() => handleSendWhatsApp(cust)}
                    className="tap-target inline-flex items-center justify-center gap-2 rounded-xl bg-[#0E6B57] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#0b5646] disabled:opacity-60 shrink-0 transition-colors"
                  >
                    <MessageCircle className="w-4 h-4 shrink-0" />
                    {sendingId === cust.id ? t('offers.openingBtn') : t('offers.sendBtn')}
                  </button>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {offerLogs.length > 0 && (
        <section className="space-y-2.5 pt-2">
          <h2 className="text-sm font-bold uppercase tracking-wide text-stone-500 dark:text-stone-400">
            {t('offers.historyTitle', { count: offerLogs.length })}
          </h2>
          <div className="space-y-2">
            {offerLogs.slice(0, 5).map((log) => (
              <div
                key={log.id}
                className="flex items-center justify-between gap-3 rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 px-3.5 py-2.5 text-sm"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <CheckCircle2 className="w-4 h-4 text-[#0E6B57] dark:text-emerald-400 shrink-0" />
                  <span className="font-semibold text-stone-800 dark:text-stone-200 truncate">
                    {log.customerName}
                  </span>
                </div>
                <span className="text-xs text-stone-500 dark:text-stone-400 shrink-0">
                  {formatDisplayDate(log.sentAt, locale)}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
