import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import en from './locales/en.json';
import hi from './locales/hi.json';
import kn from './locales/kn.json';
import type { LanguageCode } from './types';

function getInitialLanguage(): LanguageCode {
  try {
    const saved = window.localStorage.getItem('cash_runway_lang');
    if (saved === 'en' || saved === 'hi' || saved === 'kn') return saved;
  } catch {
    // ignore
  }
  return 'en';
}

void i18n.use(initReactI18next).init({
  resources: {
    en: { translation: en },
    hi: { translation: hi },
    kn: { translation: kn },
  },
  lng: getInitialLanguage(),
  fallbackLng: 'en',
  interpolation: {
    escapeValue: false,
  },
});

export function getIntlLocale(lang: string): string {
  switch (lang) {
    case 'hi':
      return 'hi-IN';
    case 'kn':
      return 'kn-IN';
    default:
      return 'en-IN';
  }
}

export default i18n;
