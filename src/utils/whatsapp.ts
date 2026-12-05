import type { TFunction } from 'i18next';
import type { Customer, Invoice } from '../types';
import { formatDisplayDate, formatINR } from './format';

/**
 * Normalize Indian mobile numbers to 91XXXXXXXXXX for wa.me links.
 */
export function normalizeIndianPhone(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.length === 10) return `91${digits}`;
  if (digits.length === 12 && digits.startsWith('91')) return digits;
  if (digits.length === 11 && digits.startsWith('0')) return `91${digits.slice(1)}`;
  return digits;
}

/**
 * Build a polite translated WhatsApp reminder link for an unpaid/overdue invoice.
 */
export function buildInvoiceReminderLink(
  invoice: Invoice,
  shopName: string,
  t: TFunction,
  locale: string = 'en-IN',
): string {
  const phone = normalizeIndianPhone(invoice.customerPhone);
  const amount = formatINR(invoice.amount);
  const due = formatDisplayDate(invoice.dueDate, locale);
  const notePart = invoice.note ? ` (${invoice.note})` : '';
  const text = t('invoices.whatsappTemplate', {
    customer: invoice.customerName,
    shop: shopName,
    amount,
    note: notePart,
    due,
  });
  return `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
}

/**
 * Format offer text ensuring it always ends with the translated STOP footer.
 */
export function formatOfferMessage(
  rawMessage: string,
  t: TFunction,
  customerName?: string,
): string {
  const trimmed = rawMessage.trim();
  const stopFooter = t('offers.stopFooter');
  const greeting = customerName ? `${t('offers.greeting', { name: customerName })}\n` : '';
  const body = `${greeting}${trimmed}`;
  if (body.endsWith(stopFooter)) {
    return body;
  }
  return `${body}\n\n${stopFooter}`;
}

/**
 * Build a WhatsApp wa.me link for a weekly offer.
 */
export function buildOfferWhatsAppLink(
  customer: Customer,
  rawMessage: string,
  t: TFunction,
): string {
  const phone = normalizeIndianPhone(customer.phone);
  const fullMessage = formatOfferMessage(rawMessage, t, customer.name);
  return `https://wa.me/${phone}?text=${encodeURIComponent(fullMessage)}`;
}
