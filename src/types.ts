export type ShopType = 'clothes' | 'grocery' | 'salon' | 'other';

export type LanguageCode = 'en' | 'hi' | 'kn';

export type ThemeMode = 'light' | 'dark';

export const PRESET_CATEGORY_COLORS = [
  '#0E6B57',
  '#1D4ED8',
  '#B45309',
  '#BE123C',
  '#6D28D9',
  '#0F766E',
  '#C2410C',
  '#475569',
] as const;

export interface User {
  id: string;
  name: string;
  phone: string;
  email?: string;
  language?: LanguageCode;
  createdAt: string; // ISO date string
}

export interface Shop {
  id: string;
  userId: string;
  name: string;
  type: ShopType;
  customType?: string | null;
  openingBalance: number; // integer rupees
  createdAt: string; // ISO date string
}

export type CustomerGroup =
  | "Men's wear"
  | "Women's wear"
  | 'Kids'
  | 'Bridal'
  | 'General';

export interface Customer {
  id: string;
  shopId: string;
  name: string;
  phone: string;
  group: CustomerGroup;
  agreedToOffers: boolean;
  createdAt: string; // ISO date string
}

export type InvoiceStatus = 'unpaid' | 'paid';

export interface Invoice {
  id: string;
  shopId: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  amount: number; // integer rupees
  dueDate: string; // ISO YYYY-MM-DD
  status: InvoiceStatus;
  paidAt?: string; // ISO date string
  note?: string;
  createdAt: string; // ISO date string
}

export type ExpenseCategory = string;

export interface ExpenseCategoryItem {
  id: string;
  shopId: string;
  name: string;
  color: string;
  systemKey: string | null;
  archivedAt: string | null;
  createdAt: string;
}

export interface Expense {
  id: string;
  shopId: string;
  categoryId: string;
  category: string;
  categoryColor: string;
  title: string;
  amount: number; // integer rupees
  date: string; // ISO YYYY-MM-DD
  createdAt: string; // ISO date string
}

export interface CategoryTotal {
  categoryId: string;
  name: string;
  color: string;
  total: number;
  percent: number;
}

export interface ExpenseMonthlySummary {
  month: string;
  total: number;
  count: number;
  previousMonthTotal: number;
  byCategory: CategoryTotal[];
}

export interface YearlyMonthRow {
  month: string;
  moneyIn: number;
  moneyOut: number;
  net: number;
}

export interface YearlyReport {
  year: string;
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
  customerName: string;
  group: CustomerGroup | 'All';
  message: string;
  sentAt: string; // ISO date string
}
