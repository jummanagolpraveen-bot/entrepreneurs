import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Store, Sparkles, AlertCircle } from 'lucide-react';
import { useApp } from '../store/AppContext';
import type { ShopType } from '../types';
import { translateApiError } from '../utils/errors';

export function OnboardingPage() {
  const { t } = useTranslation();
  const { user, saveShop } = useApp();
  const [name, setName] = useState('');
  const [type, setType] = useState<ShopType>('clothes');
  const [customType, setCustomType] = useState('');
  const [openingBalance, setOpeningBalance] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const shopTypes: { value: ShopType; label: string }[] = [
    { value: 'clothes', label: t('shopTypes.clothes') },
    { value: 'grocery', label: t('shopTypes.grocery') },
    { value: 'salon', label: t('shopTypes.salon') },
    { value: 'other', label: t('shopTypes.other') },
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    if (trimmedName.length < 2 || trimmedName.length > 60) {
      setError(t('onboarding.valShopName'));
      return;
    }
    const trimmedCustom = customType.trim();
    if (type === 'other' && (trimmedCustom.length < 2 || trimmedCustom.length > 40)) {
      setError(t('onboarding.valCustomType'));
      return;
    }
    const parsedBalance = Number(openingBalance);
    if (openingBalance.trim() === '' || Number.isNaN(parsedBalance) || parsedBalance < 0) {
      setError(t('onboarding.valBalance'));
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      await saveShop({
        name: trimmedName,
        type,
        customType: type === 'other' ? trimmedCustom : null,
        openingBalance: Math.round(parsedBalance),
      });
    } catch (err) {
      setError(translateApiError(err, t));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col justify-center bg-stone-50 dark:bg-stone-950 px-4 py-8">
      <div className="w-full max-w-md mx-auto">
        <div className="mb-6">
          <div className="inline-flex items-center gap-2 rounded-full bg-emerald-100 dark:bg-emerald-950/70 px-3 py-1 text-xs font-bold text-[#0E6B57] dark:text-emerald-300 mb-3">
            <Sparkles className="w-3.5 h-3.5" />
            {t('onboarding.badge')}
          </div>
          <h1 className="text-2xl font-extrabold text-stone-900 dark:text-stone-100">
            {user?.name
              ? t('onboarding.titleWithName', { name: user.name.split(' ')[0] })
              : t('onboarding.title')}
          </h1>
          <p className="mt-1 text-sm text-stone-600 dark:text-stone-400">
            {t('onboarding.subtitle')}
          </p>
        </div>

        <div className="rounded-3xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 shadow-sm p-6">
          {error && (
            <div
              role="alert"
              className="mb-4 flex items-start gap-2.5 rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 px-3.5 py-3 text-sm text-red-800 dark:text-red-200"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5" noValidate>
            <div>
              <label
                htmlFor="shop-name"
                className="block text-sm font-semibold text-stone-700 dark:text-stone-300 mb-1.5"
              >
                {t('onboarding.shopNameLabel')}
              </label>
              <input
                id="shop-name"
                type="text"
                maxLength={60}
                placeholder={t('onboarding.shopNamePlaceholder')}
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="tap-target w-full rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 px-3.5 py-2.5 text-base text-stone-900 dark:text-stone-100 placeholder:text-stone-400 focus:border-[#0E6B57] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="shop-type"
                className="block text-sm font-semibold text-stone-700 dark:text-stone-300 mb-1.5"
              >
                {t('onboarding.shopTypeLabel')}
              </label>
              <select
                id="shop-type"
                value={type}
                onChange={(e) => setType(e.target.value as ShopType)}
                className="tap-target w-full rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 px-3.5 py-2.5 text-base text-stone-900 dark:text-stone-100 focus:border-[#0E6B57] focus:outline-none"
              >
                {shopTypes.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>
            </div>

            {type === 'other' && (
              <div>
                <label
                  htmlFor="shop-custom-type"
                  className="block text-sm font-semibold text-stone-700 dark:text-stone-300 mb-1.5"
                >
                  {t('onboarding.customTypeLabel')}
                </label>
                <input
                  id="shop-custom-type"
                  type="text"
                  maxLength={40}
                  placeholder={t('onboarding.customTypePlaceholder')}
                  value={customType}
                  onChange={(e) => setCustomType(e.target.value)}
                  className="tap-target w-full rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 px-3.5 py-2.5 text-base text-stone-900 dark:text-stone-100 placeholder:text-stone-400 focus:border-[#0E6B57] focus:outline-none"
                />
              </div>
            )}

            <div>
              <label
                htmlFor="opening-balance"
                className="block text-sm font-semibold text-stone-700 dark:text-stone-300 mb-1.5"
              >
                {t('onboarding.openingBalanceLabel')}
              </label>
              <div className="flex items-center rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 focus-within:border-[#0E6B57] overflow-hidden">
                <span className="px-3.5 text-base font-bold text-stone-500 dark:text-stone-400 border-r border-stone-200 dark:border-stone-800">
                  ₹
                </span>
                <input
                  id="opening-balance"
                  type="number"
                  inputMode="numeric"
                  min={0}
                  step={1}
                  placeholder="250000"
                  value={openingBalance}
                  onChange={(e) => setOpeningBalance(e.target.value)}
                  className="tap-target w-full bg-transparent px-3.5 py-2.5 text-base text-stone-900 dark:text-stone-100 placeholder:text-stone-400 focus:outline-none"
                />
              </div>
              <p className="mt-1.5 text-xs text-stone-500 dark:text-stone-400">
                {t('onboarding.openingBalanceHint')}
              </p>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="tap-target w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#0E6B57] px-4 py-3 text-base font-bold text-white hover:bg-[#0b5646] disabled:opacity-60 transition-colors"
            >
              <Store className="w-5 h-5 shrink-0" />
              {submitting ? t('onboarding.submitting') : t('onboarding.submitBtn')}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
