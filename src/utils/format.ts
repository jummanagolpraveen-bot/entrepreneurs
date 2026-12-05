const KOLKATA_TZ = 'Asia/Kolkata';

const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

const inrNumberFormatter = new Intl.NumberFormat('en-IN', {
  maximumFractionDigits: 0,
});

/**
 * Format integer rupees in Indian numbering system, e.g. ₹1,25,000.
 */
export function formatINR(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return inrFormatter.format(safe);
}

/**
 * Format integer without currency symbol, e.g. 1,25,000.
 */
export function formatIndianNumber(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return inrNumberFormatter.format(safe);
}

/**
 * Return YYYY-MM-DD in Asia/Kolkata timezone (defaults to today).
 */
export function toISODate(date: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: KOLKATA_TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);

  const year = parts.find((p) => p.type === 'year')?.value ?? '1970';
  const month = parts.find((p) => p.type === 'month')?.value ?? '01';
  const day = parts.find((p) => p.type === 'day')?.value ?? '01';
  return `${year}-${month}-${day}`;
}

/**
 * Format YYYY-MM-DD or ISO timestamp into readable Indian date.
 */
export function formatDisplayDate(iso: string, locale: string = 'en-IN'): string {
  if (!iso) return '—';
  const datePart = iso.slice(0, 10);
  const [y, m, d] = datePart.split('-').map(Number);
  if (!y || !m || !d) return iso;
  const dt = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
  return dt.toLocaleDateString(locale, {
    timeZone: KOLKATA_TZ,
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

/**
 * Days overdue (positive integer) or 0 if not overdue.
 */
export function daysOverdue(dueDate: string, todayIso: string = toISODate()): number {
  if (dueDate >= todayIso) return 0;
  const [y1, m1, d1] = dueDate.split('-').map(Number);
  const [y2, m2, d2] = todayIso.split('-').map(Number);
  const t1 = Date.UTC(y1, m1 - 1, d1);
  const t2 = Date.UTC(y2, m2 - 1, d2);
  return Math.max(0, Math.round((t2 - t1) / 86_400_000));
}
