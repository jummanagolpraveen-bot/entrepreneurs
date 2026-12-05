import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Store, ArrowRight, Eye, EyeOff, AlertCircle, Globe } from 'lucide-react';
import { useApp } from '../store/AppContext';
import type { LanguageCode } from '../types';
import { translateApiError } from '../utils/errors';

const LANGUAGES: { code: LanguageCode; label: string }[] = [
  { code: 'en', label: 'English' },
  { code: 'hi', label: 'हिन्दी' },
  { code: 'kn', label: 'ಕನ್ನಡ' },
];

export function AuthPage() {
  const { t } = useTranslation();
  const { loginUser, signupUser, language, setLanguage } = useApp();
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const validate = (): string | null => {
    if (mode === 'signup' && !name.trim()) {
      return t('auth.valName');
    }
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      return t('auth.valEmail');
    }
    if (password.length < 6) {
      return t('auth.valPassword');
    }
    return null;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const validationErr = validate();
    if (validationErr) {
      setError(validationErr);
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      if (mode === 'login') {
        await loginUser(email.trim(), password);
      } else {
        await signupUser(name.trim(), email.trim(), password);
      }
    } catch (err) {
      setError(translateApiError(err, t));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col justify-center bg-stone-50 dark:bg-stone-950 px-4 py-8">
      <div className="w-full max-w-md mx-auto">
        <div className="flex items-center justify-between gap-3 mb-6">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-12 h-12 rounded-2xl bg-[#0E6B57] text-white flex items-center justify-center shadow-sm shrink-0">
              <Store className="w-6 h-6" />
            </div>
            <div className="min-w-0">
              <h1 className="text-2xl font-extrabold tracking-tight text-stone-900 dark:text-stone-100">
                {t('app.name')}
              </h1>
              <p className="text-sm text-stone-600 dark:text-stone-400">
                {t('app.tagline')}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <Globe className="w-4 h-4 text-stone-500 dark:text-stone-400" />
            <select
              aria-label={t('settings.languageTitle')}
              value={language}
              onChange={(e) => setLanguage(e.target.value as LanguageCode)}
              className="tap-target rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 px-2.5 py-1.5 text-xs font-bold text-stone-800 dark:text-stone-200 focus:border-[#0E6B57] focus:outline-none"
            >
              {LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="rounded-3xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 shadow-sm p-6">
          <div
            role="tablist"
            aria-label="Authentication mode"
            className="grid grid-cols-2 gap-1 rounded-2xl bg-stone-100 dark:bg-stone-800 p-1 mb-6"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'login'}
              onClick={() => {
                setMode('login');
                setError(null);
              }}
              className={`tap-target rounded-xl text-sm font-bold transition-colors px-2 ${
                mode === 'login'
                  ? 'bg-white dark:bg-stone-900 text-stone-900 dark:text-stone-100 shadow-xs'
                  : 'text-stone-600 dark:text-stone-400'
              }`}
            >
              {t('auth.loginTab')}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'signup'}
              onClick={() => {
                setMode('signup');
                setError(null);
              }}
              className={`tap-target rounded-xl text-sm font-bold transition-colors px-2 ${
                mode === 'signup'
                  ? 'bg-white dark:bg-stone-900 text-stone-900 dark:text-stone-100 shadow-xs'
                  : 'text-stone-600 dark:text-stone-400'
              }`}
            >
              {t('auth.signupTab')}
            </button>
          </div>

          {error && (
            <div
              role="alert"
              className="mb-4 flex items-start gap-2.5 rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 px-3.5 py-3 text-sm text-red-800 dark:text-red-200"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            {mode === 'signup' && (
              <div>
                <label
                  htmlFor="auth-name"
                  className="block text-sm font-semibold text-stone-700 dark:text-stone-300 mb-1.5"
                >
                  {t('auth.nameLabel')}
                </label>
                <input
                  id="auth-name"
                  type="text"
                  autoComplete="name"
                  placeholder={t('auth.namePlaceholder')}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="tap-target w-full rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 px-3.5 py-2.5 text-base text-stone-900 dark:text-stone-100 placeholder:text-stone-400 focus:border-[#0E6B57] focus:outline-none"
                />
              </div>
            )}

            <div>
              <label
                htmlFor="auth-email"
                className="block text-sm font-semibold text-stone-700 dark:text-stone-300 mb-1.5"
              >
                {t('auth.emailLabel')}
              </label>
              <input
                id="auth-email"
                type="email"
                autoComplete="email"
                placeholder={t('auth.emailPlaceholder')}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="tap-target w-full rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 px-3.5 py-2.5 text-base text-stone-900 dark:text-stone-100 placeholder:text-stone-400 focus:border-[#0E6B57] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="auth-password"
                className="block text-sm font-semibold text-stone-700 dark:text-stone-300 mb-1.5"
              >
                {t('auth.passwordLabel')}
              </label>
              <div className="relative">
                <input
                  id="auth-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  placeholder={t('auth.passwordPlaceholder')}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="tap-target w-full rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 px-3.5 py-2.5 pr-12 text-base text-stone-900 dark:text-stone-100 placeholder:text-stone-400 focus:border-[#0E6B57] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  aria-label={showPassword ? t('auth.hidePassword') : t('auth.showPassword')}
                  className="tap-target absolute right-1 top-1/2 -translate-y-1/2 inline-flex items-center justify-center rounded-lg text-stone-500 hover:text-stone-700 dark:text-stone-400"
                >
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="tap-target w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#0E6B57] px-4 py-3 text-base font-bold text-white hover:bg-[#0b5646] disabled:opacity-60 transition-colors"
            >
              {submitting
                ? t('auth.submitting')
                : mode === 'login'
                  ? t('auth.loginBtn')
                  : t('auth.signupBtn')}
              <ArrowRight className="w-4 h-4 shrink-0" />
            </button>
          </form>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-center gap-4 text-xs font-semibold text-stone-600 dark:text-stone-400">
          <Link to="/privacy" className="hover:underline">
            {t('legal.privacyTitle')}
          </Link>
          <span aria-hidden="true">·</span>
          <Link to="/terms" className="hover:underline">
            {t('legal.termsTitle')}
          </Link>
        </div>
      </div>
    </div>
  );
}
