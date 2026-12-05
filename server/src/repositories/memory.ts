import crypto from 'node:crypto';
import {
  PRESET_CATEGORY_COLORS,
  type CategoryTotal,
  type Customer,
  type CustomerGroup,
  type Expense,
  type ExpenseCategory,
  type ExpenseMonthlySummary,
  type Invoice,
  type LanguageCode,
  type OfferLog,
  type Shop,
  type ShopType,
  type User,
  type YearlyMonthRow,
  type YearlyReport,
} from '../types.js';
import { getKolkataTodayISO } from '../utils/date.js';
import type {
  CustomerRepository,
  ExpenseCategoryRepository,
  ExpenseRepository,
  InvoiceRepository,
  OfferLogRepository,
  Repositories,
  ShopRepository,
  UserRepository,
} from './interfaces.js';

const DEFAULT_CATEGORIES: { name: string; systemKey: string; color: string }[] = [
  { name: 'Rent', systemKey: 'rent', color: PRESET_CATEGORY_COLORS[0] },
  { name: 'Salary', systemKey: 'salary', color: PRESET_CATEGORY_COLORS[1] },
  { name: 'Stock/Raw material', systemKey: 'stock', color: PRESET_CATEGORY_COLORS[2] },
  { name: 'Electricity', systemKey: 'electricity', color: PRESET_CATEGORY_COLORS[3] },
  { name: 'Transport', systemKey: 'transport', color: PRESET_CATEGORY_COLORS[4] },
  { name: 'Marketing', systemKey: 'marketing', color: PRESET_CATEGORY_COLORS[5] },
  { name: 'Other', systemKey: 'other', color: PRESET_CATEGORY_COLORS[7] },
];

export class InMemoryUserRepository implements UserRepository {
  private items: User[] = [];

  async findById(id: string): Promise<User | null> {
    return this.items.find((u) => u.id === id) ?? null;
  }

  async findByEmail(email: string): Promise<User | null> {
    const normalized = email.trim().toLowerCase();
    return this.items.find((u) => u.email.toLowerCase() === normalized) ?? null;
  }

  async create(
    data: Omit<User, 'id' | 'createdAt' | 'language'> & { language?: LanguageCode },
  ): Promise<User> {
    const user: User = {
      id: crypto.randomUUID(),
      name: data.name,
      email: data.email.trim().toLowerCase(),
      passwordHash: data.passwordHash,
      language: data.language ?? 'en',
      createdAt: new Date().toISOString(),
    };
    this.items.push(user);
    return user;
  }

  async updateLanguage(id: string, language: LanguageCode): Promise<User | null> {
    const idx = this.items.findIndex((u) => u.id === id);
    if (idx === -1) return null;
    const updated: User = { ...this.items[idx], language };
    this.items[idx] = updated;
    return updated;
  }

  async deleteById(id: string): Promise<boolean> {
    const idx = this.items.findIndex((u) => u.id === id);
    if (idx === -1) return false;
    this.items.splice(idx, 1);
    return true;
  }
}

export class InMemoryShopRepository implements ShopRepository {
  private items: Shop[] = [];

  async findByUserId(userId: string): Promise<Shop | null> {
    return this.items.find((s) => s.userId === userId) ?? null;
  }

  async upsertByUserId(
    userId: string,
    data: {
      name: string;
      type: ShopType;
      customType: string | null;
      openingBalance: number;
    },
  ): Promise<{ shop: Shop; isNew: boolean }> {
    const idx = this.items.findIndex((s) => s.userId === userId);
    if (idx !== -1) {
      const updated: Shop = {
        ...this.items[idx],
        name: data.name,
        type: data.type,
        customType: data.customType,
        openingBalance: data.openingBalance,
      };
      this.items[idx] = updated;
      return { shop: updated, isNew: false };
    }

    const created: Shop = {
      id: crypto.randomUUID(),
      userId,
      name: data.name,
      type: data.type,
      customType: data.customType,
      openingBalance: data.openingBalance,
      createdAt: new Date().toISOString(),
    };
    this.items.push(created);
    return { shop: created, isNew: true };
  }
}

export class InMemoryExpenseCategoryRepository implements ExpenseCategoryRepository {
  private items: ExpenseCategory[] = [];

  async listByShopId(shopId: string): Promise<ExpenseCategory[]> {
    return this.items
      .filter((c) => c.shopId === shopId && c.archivedAt === null)
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  }

  async findByIdAndShopId(id: string, shopId: string): Promise<ExpenseCategory | null> {
    return (
      this.items.find((c) => c.id === id && c.shopId === shopId && c.archivedAt === null) ??
      null
    );
  }

  async findByNameInsensitive(
    shopId: string,
    name: string,
  ): Promise<ExpenseCategory | null> {
    const target = name.trim().toLowerCase();
    return (
      this.items.find(
        (c) =>
          c.shopId === shopId &&
          c.archivedAt === null &&
          c.name.trim().toLowerCase() === target,
      ) ?? null
    );
  }

  async seedDefaults(shopId: string): Promise<ExpenseCategory[]> {
    const existing = await this.listByShopId(shopId);
    if (existing.length > 0) return existing;

    const now = Date.now();
    const created = DEFAULT_CATEGORIES.map((def, idx) => {
      const cat: ExpenseCategory = {
        id: crypto.randomUUID(),
        shopId,
        name: def.name,
        color: def.color,
        systemKey: def.systemKey,
        archivedAt: null,
        createdAt: new Date(now + idx).toISOString(),
      };
      this.items.push(cat);
      return cat;
    });
    return created;
  }

  async create(
    shopId: string,
    data: { name: string; color: string; systemKey?: string | null },
  ): Promise<ExpenseCategory> {
    const cat: ExpenseCategory = {
      id: crypto.randomUUID(),
      shopId,
      name: data.name.trim(),
      color: data.color,
      systemKey: data.systemKey ?? null,
      archivedAt: null,
      createdAt: new Date().toISOString(),
    };
    this.items.push(cat);
    return cat;
  }

  async updateByIdAndShopId(
    id: string,
    shopId: string,
    patch: Partial<{ name: string; color: string }>,
  ): Promise<ExpenseCategory | null> {
    const idx = this.items.findIndex(
      (c) => c.id === id && c.shopId === shopId && c.archivedAt === null,
    );
    if (idx === -1) return null;
    const updated: ExpenseCategory = {
      ...this.items[idx],
      ...(patch.name !== undefined ? { name: patch.name.trim() } : {}),
      ...(patch.color !== undefined ? { color: patch.color } : {}),
    };
    this.items[idx] = updated;
    return updated;
  }

  async archiveByIdAndShopId(id: string, shopId: string): Promise<boolean> {
    const idx = this.items.findIndex(
      (c) => c.id === id && c.shopId === shopId && c.archivedAt === null,
    );
    if (idx === -1) return false;
    this.items[idx] = {
      ...this.items[idx],
      archivedAt: new Date().toISOString(),
    };
    return true;
  }
}

export class InMemoryCustomerRepository implements CustomerRepository {
  private items: Customer[] = [];

  async listByShopId(shopId: string): Promise<Customer[]> {
    return this.items
      .filter((c) => c.shopId === shopId)
      .sort((a, b) => a.name.localeCompare(b.name));
  }

  async findByIdAndShopId(id: string, shopId: string): Promise<Customer | null> {
    return this.items.find((c) => c.id === id && c.shopId === shopId) ?? null;
  }

  async create(
    shopId: string,
    data: {
      name: string;
      phone: string;
      group: CustomerGroup;
      agreedToOffers: boolean;
    },
  ): Promise<Customer> {
    const customer: Customer = {
      id: crypto.randomUUID(),
      shopId,
      name: data.name,
      phone: data.phone,
      group: data.group,
      agreedToOffers: data.agreedToOffers,
      createdAt: new Date().toISOString(),
    };
    this.items.push(customer);
    return customer;
  }

  async updateByIdAndShopId(
    id: string,
    shopId: string,
    patch: Partial<{
      name: string;
      phone: string;
      group: CustomerGroup;
      agreedToOffers: boolean;
    }>,
  ): Promise<Customer | null> {
    const idx = this.items.findIndex((c) => c.id === id && c.shopId === shopId);
    if (idx === -1) return null;
    const updated: Customer = {
      ...this.items[idx],
      ...patch,
    };
    this.items[idx] = updated;
    return updated;
  }
}

export class InMemoryInvoiceRepository implements InvoiceRepository {
  private items: Invoice[] = [];

  async listByShopId(shopId: string): Promise<Invoice[]> {
    return this.items
      .filter((i) => i.shopId === shopId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  async findByIdAndShopId(id: string, shopId: string): Promise<Invoice | null> {
    return this.items.find((i) => i.id === id && i.shopId === shopId) ?? null;
  }

  async create(
    shopId: string,
    data: {
      customerName: string;
      amount: number;
      dueDate: string;
      note: string | null;
    },
  ): Promise<Invoice> {
    const invoice: Invoice = {
      id: crypto.randomUUID(),
      shopId,
      customerName: data.customerName,
      amount: data.amount,
      dueDate: data.dueDate,
      note: data.note,
      paidAt: null,
      createdAt: new Date().toISOString(),
    };
    this.items.push(invoice);
    return invoice;
  }

  async markPaidByIdAndShopId(
    id: string,
    shopId: string,
    paidAt: string,
  ): Promise<Invoice | null> {
    const idx = this.items.findIndex((i) => i.id === id && i.shopId === shopId);
    if (idx === -1) return null;
    const updated: Invoice = {
      ...this.items[idx],
      paidAt: this.items[idx].paidAt ?? paidAt,
    };
    this.items[idx] = updated;
    return updated;
  }
}

function buildCategoryBreakdown(items: Expense[]): CategoryTotal[] {
  const totalAll = items.reduce((s, e) => s + e.amount, 0);
  const map = new Map<string, { categoryId: string; name: string; color: string; total: number }>();

  for (const exp of items) {
    const existing = map.get(exp.categoryId);
    if (existing) {
      existing.total += exp.amount;
    } else {
      map.set(exp.categoryId, {
        categoryId: exp.categoryId,
        name: exp.category,
        color: exp.categoryColor,
        total: exp.amount,
      });
    }
  }

  return Array.from(map.values())
    .map((entry) => ({
      ...entry,
      percent: totalAll > 0 ? Math.round((entry.total / totalAll) * 100) : 0,
    }))
    .sort((a, b) => b.total - a.total);
}

export class InMemoryExpenseRepository implements ExpenseRepository {
  private items: Expense[] = [];

  constructor(private readonly invoiceRepo: InMemoryInvoiceRepository) {}

  async listByShopId(shopId: string): Promise<Expense[]> {
    return this.items
      .filter((e) => e.shopId === shopId)
      .sort((a, b) => b.date.localeCompare(a.date));
  }

  async findByIdAndShopId(id: string, shopId: string): Promise<Expense | null> {
    return this.items.find((e) => e.id === id && e.shopId === shopId) ?? null;
  }

  async create(
    shopId: string,
    data: {
      label: string;
      amount: number;
      categoryId: string;
      category: string;
      categoryColor: string;
      date: string;
    },
  ): Promise<Expense> {
    const expense: Expense = {
      id: crypto.randomUUID(),
      shopId,
      label: data.label,
      amount: data.amount,
      categoryId: data.categoryId,
      category: data.category,
      categoryColor: data.categoryColor,
      date: data.date,
      createdAt: new Date().toISOString(),
    };
    this.items.push(expense);
    return expense;
  }

  async updateByIdAndShopId(
    id: string,
    shopId: string,
    patch: Partial<{
      label: string;
      amount: number;
      categoryId: string;
      category: string;
      categoryColor: string;
      date: string;
    }>,
  ): Promise<Expense | null> {
    const idx = this.items.findIndex((e) => e.id === id && e.shopId === shopId);
    if (idx === -1) return null;
    const updated: Expense = {
      ...this.items[idx],
      ...patch,
    };
    this.items[idx] = updated;
    return updated;
  }

  async deleteByIdAndShopId(id: string, shopId: string): Promise<boolean> {
    const idx = this.items.findIndex((e) => e.id === id && e.shopId === shopId);
    if (idx === -1) return false;
    this.items.splice(idx, 1);
    return true;
  }

  async countByCategoryId(shopId: string, categoryId: string): Promise<number> {
    return this.items.filter((e) => e.shopId === shopId && e.categoryId === categoryId)
      .length;
  }

  async reassignCategory(
    shopId: string,
    fromCategoryId: string,
    toCategory: ExpenseCategory,
  ): Promise<void> {
    for (let i = 0; i < this.items.length; i++) {
      const exp = this.items[i];
      if (exp.shopId === shopId && exp.categoryId === fromCategoryId) {
        this.items[i] = {
          ...exp,
          categoryId: toCategory.id,
          category: toCategory.name,
          categoryColor: toCategory.color,
        };
      }
    }
  }

  async syncCategoryMetadata(
    shopId: string,
    category: ExpenseCategory,
  ): Promise<void> {
    for (let i = 0; i < this.items.length; i++) {
      const exp = this.items[i];
      if (exp.shopId === shopId && exp.categoryId === category.id) {
        this.items[i] = {
          ...exp,
          category: category.name,
          categoryColor: category.color,
        };
      }
    }
  }

  async getMonthlySummary(
    shopId: string,
    month: string,
    previousMonth: string,
  ): Promise<ExpenseMonthlySummary> {
    const shopExpenses = this.items.filter((e) => e.shopId === shopId);
    const currentItems = shopExpenses.filter((e) => e.date.startsWith(month));
    const prevItems = shopExpenses.filter((e) => e.date.startsWith(previousMonth));

    const total = currentItems.reduce((s, e) => s + e.amount, 0);
    const previousMonthTotal = prevItems.reduce((s, e) => s + e.amount, 0);

    return {
      month,
      total,
      count: currentItems.length,
      previousMonthTotal,
      byCategory: buildCategoryBreakdown(currentItems),
    };
  }

  async getYearlyReport(
    shopId: string,
    year: string,
    previousYear: string,
  ): Promise<YearlyReport> {
    const shopExpenses = this.items.filter((e) => e.shopId === shopId);
    const shopInvoices = await this.invoiceRepo.listByShopId(shopId);

    const months: YearlyMonthRow[] = Array.from({ length: 12 }, (_, idx) => {
      const mm = String(idx + 1).padStart(2, '0');
      return {
        month: `${year}-${mm}`,
        moneyIn: 0,
        moneyOut: 0,
        net: 0,
      };
    });

    const yearExpenses: Expense[] = [];
    let previousYearMoneyOut = 0;

    for (const exp of shopExpenses) {
      if (exp.date.startsWith(`${year}-`)) {
        yearExpenses.push(exp);
        const mIdx = Number(exp.date.slice(5, 7)) - 1;
        if (mIdx >= 0 && mIdx < 12) {
          months[mIdx].moneyOut += exp.amount;
        }
      } else if (exp.date.startsWith(`${previousYear}-`)) {
        previousYearMoneyOut += exp.amount;
      }
    }

    for (const inv of shopInvoices) {
      if (!inv.paidAt) continue;
      const paidIso = getKolkataTodayISO(new Date(inv.paidAt));
      if (paidIso.startsWith(`${year}-`)) {
        const mIdx = Number(paidIso.slice(5, 7)) - 1;
        if (mIdx >= 0 && mIdx < 12) {
          months[mIdx].moneyIn += inv.amount;
        }
      }
    }

    let totalIn = 0;
    let totalOut = 0;
    let highestOutMonth: string | null = null;
    let highestOutAmount = 0;

    for (const row of months) {
      row.net = row.moneyIn - row.moneyOut;
      totalIn += row.moneyIn;
      totalOut += row.moneyOut;
      if (row.moneyOut > highestOutAmount) {
        highestOutAmount = row.moneyOut;
        highestOutMonth = row.month;
      }
    }

    return {
      year,
      months,
      totals: {
        moneyIn: totalIn,
        moneyOut: totalOut,
        net: totalIn - totalOut,
        avgMonthlyOut: Math.round(totalOut / 12),
        highestOutMonth,
      },
      byCategory: buildCategoryBreakdown(yearExpenses),
      previousYearMoneyOut,
    };
  }
}

export class InMemoryOfferLogRepository implements OfferLogRepository {
  private items: OfferLog[] = [];

  async listByShopId(shopId: string): Promise<OfferLog[]> {
    return this.items
      .filter((o) => o.shopId === shopId)
      .sort((a, b) => b.sentAt.localeCompare(a.sentAt));
  }

  async findLatestByCustomerIdAndShopId(
    customerId: string,
    shopId: string,
  ): Promise<OfferLog | null> {
    const matching = this.items
      .filter((o) => o.customerId === customerId && o.shopId === shopId)
      .sort((a, b) => b.sentAt.localeCompare(a.sentAt));
    return matching[0] ?? null;
  }

  async create(
    shopId: string,
    data: {
      customerId: string;
      message: string;
    },
  ): Promise<OfferLog> {
    const log: OfferLog = {
      id: crypto.randomUUID(),
      shopId,
      customerId: data.customerId,
      message: data.message,
      sentAt: new Date().toISOString(),
    };
    this.items.push(log);
    return log;
  }
}

export function createInMemoryRepositories(): Repositories {
  const invoices = new InMemoryInvoiceRepository();
  return {
    users: new InMemoryUserRepository(),
    shops: new InMemoryShopRepository(),
    expenseCategories: new InMemoryExpenseCategoryRepository(),
    customers: new InMemoryCustomerRepository(),
    invoices,
    expenses: new InMemoryExpenseRepository(invoices),
    offerLogs: new InMemoryOfferLogRepository(),
  };
}
