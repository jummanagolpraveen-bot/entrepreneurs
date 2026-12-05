import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, ShieldCheck } from 'lucide-react';

export function LegalPage({ doc }: { doc: 'privacy' | 'terms' }) {
  const { t } = useTranslation();

  return (
    <div className="min-h-screen bg-stone-50 dark:bg-stone-950 px-4 py-8">
      <div className="max-w-2xl mx-auto space-y-6">
        <Link
          to="/"
          className="tap-target inline-flex items-center gap-2 text-sm font-bold text-[#0E6B57] dark:text-emerald-400 hover:underline"
        >
          <ArrowLeft className="w-4 h-4" />
          {t('legal.back')}
        </Link>

        <article className="rounded-3xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-6 sm:p-8 space-y-5">
          <div className="inline-flex items-center gap-2 rounded-full bg-amber-100 dark:bg-amber-950/60 px-3 py-1 text-xs font-bold text-amber-900 dark:text-amber-300">
            <ShieldCheck className="w-3.5 h-3.5" />
            {t('legal.draftBadge')}
          </div>

          <h1 className="text-2xl font-extrabold text-stone-900 dark:text-stone-100">
            {doc === 'privacy' ? t('legal.privacyTitle') : t('legal.termsTitle')}
          </h1>

          {doc === 'privacy' ? (
            <div className="space-y-4 text-sm leading-relaxed text-stone-700 dark:text-stone-300">
              <p>{t('legal.privacy.dataStored')}</p>
              <p>{t('legal.privacy.whatsapp')}</p>
              <p>{t('legal.privacy.consent')}</p>
              <p>{t('legal.privacy.deletion')}</p>
            </div>
          ) : (
            <div className="space-y-4 text-sm leading-relaxed text-stone-700 dark:text-stone-300">
              <p>{t('legal.terms.service')}</p>
              <p>{t('legal.terms.consentResponsibility')}</p>
              <p>{t('legal.terms.records')}</p>
              <p>{t('legal.terms.termination')}</p>
            </div>
          )}
        </article>
      </div>
    </div>
  );
}
