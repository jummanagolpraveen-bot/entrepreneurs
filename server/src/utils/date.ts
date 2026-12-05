const KOLKATA_TZ = 'Asia/Kolkata';

/**
 * Returns YYYY-MM-DD in Asia/Kolkata timezone.
 */
export function getKolkataTodayISO(date: Date = new Date()): string {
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

export function getKolkataMonthISO(date: Date = new Date()): string {
  return getKolkataTodayISO(date).slice(0, 7);
}

export function getKolkataYearISO(date: Date = new Date()): string {
  return getKolkataTodayISO(date).slice(0, 4);
}
