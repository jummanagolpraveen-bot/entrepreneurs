import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Store,
  Moon,
  Sun,
  Globe,
  LogOut,
  Trash2,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { useApp } from '../store/AppContext';
import type { LanguageCode, ShopType } from '../types';
import { translateApiError } from '../utils/errors';
import { ManageCategoriesSection } from '../components/settings/ManageCategoriesSection';
import { Modal } from '../components/ui/Modal';

const LANGUAGES: { code: LanguageCode; native: string }[] = [
  { code: 'en', native: 'English' },
  { code: 'hi', native: 'हिन्दी' },
  { code: 'kn', native: 'ಕನ್ನಡ' },
];

export function SettingsPage() {
  const { t } = useTranslation();
  const {
    user,
    shop,
    theme,
    toggleTheme,
    language,
    setLanguage,
    saveShop,
    logoutUser,
    deleteAccount,
  } = useApp();

  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [deletingAccount, setDeletingAccount] = useState(false);

  const [name, setName] = useState(shop?.name ?? '');
  const [type, setType] = useState<ShopType>(shop?.type ?? 'clothes');
  const [customType, setCustomType] = useState(shop?.customType ?? '');
  const [openingBalance, setOpeningBalance] = useState(
    shop ? String(shop.openingBalance) : '0',
  );
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const shopTypes: { value: ShopType; label: string }[] = [
    { value: 'clothes', label: t('shopTypes.clothes') },
    { value: 'grocery', label: t('shopTypes.grocery') },
    { value: 'salon', label: t('shopTypes.salon') },
    { value: 'other', label: t('shopTypes.other') },
  ];

  useEffect(() => {
    if (shop) {
      setName(shop.name);
      setType(shop.type);
      setCustomType(shop.customType ?? '');
      setOpeningBalance(String(shop.openingBalance));
    }
  }, [shop]);

  const handleSave = async (e: React.FormEvent) => {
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
    const parsed = Number(openingBalance);
    if (openingBalance.trim() === '' || Number.isNaN(parsed) || parsed < 0) {
      setError(t('onboarding.valBalance'));
      return;
    }

    setSaving(true);
    setError(null);
    setSavedNotice(false);
    try {
      await saveShop({
        name: trimmedName,
        type,
        customType: type === 'other' ? trimmedCustom : null,
        openingBalance: Math.round(parsed),
      });
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 3000);
    } catch (err) {
      setError(translateApiError(err, t));
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!deletePassword) {
      setDeleteError(t('auth.valPassword'));
      return;
    }
    setDeletingAccount(true);
    setDeleteError(null);
    try {
      await deleteAccount(deletePassword);
    } catch (err) {
      setDeleteError(translateApiError(err, t));
    } finally {
      setDeletingAccount(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-stone-900 dark:text-stone-100">
          {t('settings.title')}
        </h1>
        <p className="text-sm text-stone-600 dark:text-stone-400">
          {t('settings.signedInAs', { name: user?.name ?? '' })}
          {user?.email ? ` (${user.email})` : ''}
        </p>
      </div>

      {/* Shop Profile */}
      <section className="rounded-2xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-5">
        <div className="flex items-center gap-2.5 mb-4">
          <Store className="w-5 h-5 text-[#0E6B57] dark:text-emerald-400 shrink-0" />
          <h2 className="text-base font-extrabold text-stone-900 dark:text-stone-100">
            {t('settings.shopProfile')}
          </h2>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-4 flex items-start gap-2 rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 px-3 py-2.5 text-sm text-red-800 dark:text-red-200"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {savedNotice && (
          <div className="mb-4 flex items-center gap-2 rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/50 px-3 py-2.5 text-sm font-semibold text-[#0E6B57] dark:text-emerald-300">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            {t('settings.savedNotice')}
          </div>
        )}

        <form onSubmit={handleSave} className="space-y-4" noValidate>
          <div>
            <label
              htmlFor="set-shop-name"
              className="block text-sm font-semibold text-stone-700 dark:text-stone-300 mb-1.5"
            >
              {t('onboarding.shopNameLabel')}
            </label>
            <input
              id="set-shop-name"
              type="text"
              maxLength={60}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="tap-target w-full rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 px-3.5 py-2.5 text-base text-stone-900 dark:text-stone-100 focus:border-[#0E6B57] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="set-shop-type"
                className="block text-sm font-semibold text-stone-700 dark:text-stone-300 mb-1.5"
              >
                {t('onboarding.shopTypeLabel')}
              </label>
              <select
                id="set-shop-type"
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

            <div>
              <label
                htmlFor="set-opening-balance"
                className="block text-sm font-semibold text-stone-700 dark:text-stone-300 mb-1.5"
              >
                {t('onboarding.openingBalanceLabel')}
              </label>
              <input
                id="set-opening-balance"
                type="number"
                inputMode="numeric"
                min={0}
                step={1}
                value={openingBalance}
                onChange={(e) => setOpeningBalance(e.target.value)}
                className="tap-target w-full rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 px-3.5 py-2.5 text-base text-stone-900 dark:text-stone-100 focus:border-[#0E6B57] focus:outline-none"
              />
            </div>
          </div>

          {type === 'other' && (
            <div>
              <label
                htmlFor="set-custom-type"
                className="block text-sm font-semibold text-stone-700 dark:text-stone-300 mb-1.5"
              >
                {t('onboarding.customTypeLabel')}
              </label>
              <input
                id="set-custom-type"
                type="text"
                maxLength={40}
                placeholder={t('onboarding.customTypePlaceholder')}
                value={customType}
                onChange={(e) => setCustomType(e.target.value)}
                className="tap-target w-full rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 px-3.5 py-2.5 text-base text-stone-900 dark:text-stone-100 focus:border-[#0E6B57] focus:outline-none"
              />
            </div>
          )}

          <button
            type="submit"
            disabled={saving}
            className="tap-target rounded-xl bg-[#0E6B57] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#0b5646] disabled:opacity-60 transition-colors"
          >
            {saving ? t('common.saving') : t('settings.saveChanges')}
          </button>
        </form>
      </section>

      {/* Appearance & Language */}
      <section className="rounded-2xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 divide-y divide-stone-200 dark:divide-stone-800">
        <div className="p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            {theme === 'dark' ? (
              <Moon className="w-5 h-5 text-emerald-400 shrink-0" />
            ) : (
              <Sun className="w-5 h-5 text-[#0E6B57] shrink-0" />
            )}
            <div>
              <p className="text-sm font-bold text-stone-900 dark:text-stone-100">
                {t('settings.appearance')}
              </p>
              <p className="text-xs text-stone-500 dark:text-stone-400">
                {theme === 'dark' ? t('settings.usingDark') : t('settings.usingLight')}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={toggleTheme}
            className="tap-target rounded-xl border border-stone-300 dark:border-stone-700 px-4 py-2 text-sm font-bold text-stone-800 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors"
          >
            {theme === 'dark' ? t('settings.switchToLight') : t('settings.switchToDark')}
          </button>
        </div>

        <div className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Globe className="w-5 h-5 text-[#0E6B57] dark:text-emerald-400 shrink-0" />
            <div>
              <p className="text-sm font-bold text-stone-900 dark:text-stone-100">
                {t('settings.languageTitle')}
              </p>
              <p className="text-xs text-stone-500 dark:text-stone-400">
                {t('settings.languageDesc')}
              </p>
            </div>
          </div>

          <select
            aria-label={t('settings.languageTitle')}
            value={language}
            onChange={(e) => setLanguage(e.target.value as LanguageCode)}
            className="tap-target rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 px-3.5 py-2 text-sm font-semibold text-stone-900 dark:text-stone-100 focus:border-[#0E6B57] focus:outline-none"
          >
            {LANGUAGES.map((l) => (
              <option key={l.code} value={l.code}>
                {l.native}
              </option>
            ))}
          </select>
        </div>
      </section>

      <ManageCategoriesSection />

      <section className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={logoutUser}
          className="tap-target w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 px-5 py-3 text-sm font-bold text-stone-800 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors"
        >
          <LogOut className="w-4 h-4 shrink-0" />
          {t('settings.logout')}
        </button>

        <button
          type="button"
          onClick={() => {
            setDeletePassword('');
            setDeleteError(null);
            setDeleteModalOpen(true);
          }}
          className="tap-target w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 px-5 py-3 text-sm font-bold text-red-700 dark:text-red-300 hover:bg-red-100 dark:hover:bg-red-950/70 transition-colors"
        >
          <Trash2 className="w-4 h-4 shrink-0" />
          {t('settings.deleteAccount')}
        </button>
      </section>

      <Modal
        open={deleteModalOpen}
        title={t('settings.deleteAccountTitle')}
        onClose={() => setDeleteModalOpen(false)}
      >
        <form onSubmit={handleDeleteAccount} className="space-y-4" noValidate>
          <p className="text-sm text-stone-600 dark:text-stone-400">
            {t('settings.deleteAccountDesc')}
          </p>
          {deleteError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 px-3 py-2.5 text-sm text-red-800 dark:text-red-200"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{deleteError}</span>
            </div>
          )}
          <div>
            <label
              htmlFor="delete-account-password"
              className="block text-sm font-semibold text-stone-700 dark:text-stone-300 mb-1.5"
            >
              {t('auth.passwordLabel')}
            </label>
            <input
              id="delete-account-password"
              type="password"
              value={deletePassword}
              onChange={(e) => setDeletePassword(e.target.value)}
              className="tap-target w-full rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 px-3.5 py-2.5 text-base text-stone-900 dark:text-stone-100 focus:border-red-600 focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={deletingAccount}
            className="tap-target w-full rounded-xl bg-red-600 px-4 py-3 text-base font-bold text-white hover:bg-red-700 disabled:opacity-60"
          >
            {deletingAccount ? t('common.saving') : t('settings.deleteAccountConfirm')}
          </button>
        </form>
      </Modal>
    </div>
  );
}
