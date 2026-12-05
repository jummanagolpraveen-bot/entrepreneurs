import type { Customer, CustomerGroup, Expense, Invoice, OfferLog } from '../types';
import { toISODate } from './format';

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

/**
 * An invoice is overdue if unpaid and its due date is strictly before today.
 */
export function isInvoiceOverdue(
  invoice: Invoice,
  todayIso: string = toISODate(),
): boolean {
  return invoice.status === 'unpaid' && invoice.dueDate < todayIso;
}

/**
 * Cash in hand = opening balance + paid invoices - all expenses.
 */
export function calculateCashInHand(
  openingBalance: number,
  invoices: Invoice[],
  expenses: Expense[],
): number {
  const paidTotal = invoices
    .filter((inv) => inv.status === 'paid')
    .reduce((sum, inv) => sum + inv.amount, 0);
  const expenseTotal = expenses.reduce((sum, exp) => sum + exp.amount, 0);
  return openingBalance + paidTotal - expenseTotal;
}

/**
 * Total unpaid invoices (waiting to receive).
 */
export function calculateWaitingToReceive(invoices: Invoice[]): number {
  return invoices
    .filter((inv) => inv.status === 'unpaid')
    .reduce((sum, inv) => sum + inv.amount, 0);
}

/**
 * Sum of expenses in the current calendar month (YYYY-MM).
 */
export function calculateSpentThisMonth(
  expenses: Expense[],
  now: Date = new Date(),
): number {
  const monthPrefix = toISODate(now).slice(0, 7);
  return expenses
    .filter((exp) => exp.date.startsWith(monthPrefix))
    .reduce((sum, exp) => sum + exp.amount, 0);
}

/**
 * Runway (months) = cash / expenses this month.
 * Returns null when there are no expenses this month so the UI displays "—".
 */
export function calculateRunwayMonths(
  cashInHand: number,
  spentThisMonth: number,
): number | null {
  if (spentThisMonth <= 0) return null;
  if (cashInHand <= 0) return 0;
  return cashInHand / spentThisMonth;
}

export interface OfferEligibilityResult {
  eligible: Customer[];
  skippedNotOptedIn: number;
  skippedCooldown: number;
  lastMessagedMap: Record<string, string>;
}

/**
 * Offers rule:
 * Only message customers in the selected group who agreed to offers
 * AND have not been messaged in the last 7 days.
 */
export function getOfferEligibility(
  customers: Customer[],
  offerLogs: OfferLog[],
  selectedGroup: CustomerGroup | 'All',
  now: Date = new Date(),
): OfferEligibilityResult {
  const nowMs = now.getTime();
  const lastMessagedMap: Record<string, string> = {};

  for (const log of offerLogs) {
    const existing = lastMessagedMap[log.customerId];
    if (!existing || log.sentAt > existing) {
      lastMessagedMap[log.customerId] = log.sentAt;
    }
  }

  const groupCustomers =
    selectedGroup === 'All'
      ? customers
      : customers.filter((c) => c.group === selectedGroup);

  const eligible: Customer[] = [];
  let skippedNotOptedIn = 0;
  let skippedCooldown = 0;

  for (const customer of groupCustomers) {
    if (!customer.agreedToOffers) {
      skippedNotOptedIn += 1;
      continue;
    }
    const lastSent = lastMessagedMap[customer.id];
    if (lastSent) {
      const diffMs = nowMs - new Date(lastSent).getTime();
      if (diffMs < SEVEN_DAYS_MS) {
        skippedCooldown += 1;
        continue;
      }
    }
    eligible.push(customer);
  }

  return {
    eligible,
    skippedNotOptedIn,
    skippedCooldown,
    lastMessagedMap,
  };
}
