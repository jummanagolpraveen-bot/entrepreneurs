import type { TFunction } from 'i18next';
import { ApiError } from '../services/api';

/**
 * Maps server error codes to translated UI strings. Never exposes raw English server messages.
 */
export function translateApiError(err: unknown, t: TFunction): string {
  if (err instanceof ApiError) {
    const key = `errors.${err.code}`;
    const translated = t(key);
    if (translated !== key) {
      return translated;
    }
  }
  return t('errors.UNKNOWN_ERROR');
}
