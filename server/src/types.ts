export type ShopType = 'clothes' | 'grocery' | 'salon' | 'other';

export type LanguageCode = 'en' | 'hi' | 'kn';

export type CustomerGroup =
  | "Men's wear"
  | "Women's wear"
  | 'Kids'
  | 'Bridal'
  | 'Other';

export const PRESET_CATEGORY_COLORS = [
  '#0E6B57', // Deep Green
  '#1D4ED8', // Royal Blue
  '#B45309', // Warm Amber
  '#BE123C', // Crimson Rose
  '#6D28D9', // Violet
  '#0F766E', // Teal
  '#C2410C', // Burnt Orange
  '#475569', // Slate
] as const;

export type CategoryColor = (typeof PRESET_CATEGORY_COLORS)[number];

export interface User {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  language: LanguageCode;
  createdAt: string;
}

export type PublicUser = Omit<User, 'passwordHash'>;

export interface Shop {
  id: string;
  userId: string;
  name: string;
  type: ShopType;
  customType: string | null;
  openingBalance: number; // positive or zero integer rupees
  createdAt: string;
}

export interface ExpenseCategory {
  id: string;
  shopId: string;
  name: string;
  color: string;
  systemKey: string | null;
  archivedAt: string | null;
  createdAt: string;
}

export interface Customer {
  id: string;
  shopId: string;
  name: string;
  phone: string;
  group: CustomerGroup;
  agreedToOffers: boolean;
  createdAt: string;
}

/**
 * Stored Invoice model: never stores `status`.
 * Paid / unpaid / overdue is computed dynamically from `paidAt` and `dueDate`.
 */
export interface Invoice {
  id: string;
  shopId: string;
  customerName: string;
  amount: number; // positive integer rupees
  dueDate: string; // ISO YYYY-MM-DD
  note: string | null;
  paidAt: string | null; // ISO timestamp or null if unpaid
  createdAt: string;
}

export interface Expense {
  id: string;
  shopId: string;
  categoryId: string;
  category: string; // backward-compatible category name
  categoryColor: string;
  label: string;
  amount: number; // positive integer rupees
  date: string; // ISO YYYY-MM-DD
  createdAt: string;
}

export interface CategoryTotal {
  categoryId: string;
  name: string;
  color: string;
  total: number;
  percent: number;
}

export interface ExpenseMonthlySummary {
  month: string; // YYYY-MM
  total: number;
  count: number;
  previousMonthTotal: number;
  byCategory: CategoryTotal[];
}

export interface YearlyMonthRow {
  month: string; // YYYY-MM
  moneyIn: number;
  moneyOut: number;
  net: number;
}

export interface YearlyReport {
  year: string; // YYYY
  months: YearlyMonthRow[];
  totals: {
    moneyIn: number;
    moneyOut: number;
    net: number;
    avgMonthlyOut: number;
    highestOutMonth: string | null;
  };
  byCategory: CategoryTotal[];
  previousYearMoneyOut: number;
}

export interface OfferLog {
  id: string;
  shopId: string;
  customerId: string;
  message: string;
  sentAt: string; // ISO timestamp
}

export interface DashboardSummary {
  cashInHand: number;
  waitingToReceive: number;
  spentThisMonth: number;
  runwayMonths: number | null;
  overdueInvoices: Invoice[];
}

export interface ApiErrorBody {
  error: {
    code: string;
    message: string;
    fields?: Record<string, string>;
  };
}
