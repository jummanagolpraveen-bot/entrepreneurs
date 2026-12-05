import { PrismaClient } from '@prisma/client';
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

function mapUser(u: {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  language: string;
  createdAt: Date;
}): User {
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    passwordHash: u.passwordHash,
    language: (u.language as LanguageCode) || 'en',
    createdAt: u.createdAt.toISOString(),
  };
}

function mapShop(s: {
  id: string;
  userId: string;
  name: string;
  type: string;
  customType: string | null;
  openingBalance: number;
  createdAt: Date;
}): Shop {
  return {
    id: s.id,
    userId: s.userId,
    name: s.name,
    type: s.type as ShopType,
    customType: s.customType,
    openingBalance: s.openingBalance,
    createdAt: s.createdAt.toISOString(),
  };
}

function mapCategory(c: {
  id: string;
  shopId: string;
  name: string;
  color: string;
  systemKey: string | null;
  archivedAt: Date | null;
  createdAt: Date;
}): ExpenseCategory {
  return {
    id: c.id,
    shopId: c.shopId,
    name: c.name,
    color: c.color,
    systemKey: c.systemKey,
    archivedAt: c.archivedAt ? c.archivedAt.toISOString() : null,
    createdAt: c.createdAt.toISOString(),
  };
}

function mapCustomer(c: {
  id: string;
  shopId: string;
  name: string;
  phone: string;
  group: string;
  agreedToOffers: boolean;
  createdAt: Date;
}): Customer {
  return {
    id: c.id,
    shopId: c.shopId,
    name: c.name,
    phone: c.phone,
    group: c.group as CustomerGroup,
    agreedToOffers: c.agreedToOffers,
    createdAt: c.createdAt.toISOString(),
  };
}

function mapInvoice(i: {
  id: string;
  shopId: string;
  customerName: string;
  amount: number;
  dueDate: string;
  note: string | null;
  paidAt: Date | null;
  createdAt: Date;
}): Invoice {
  return {
    id: i.id,
    shopId: i.shopId,
    customerName: i.customerName,
    amount: i.amount,
    dueDate: i.dueDate,
    note: i.note,
    paidAt: i.paidAt ? i.paidAt.toISOString() : null,
    createdAt: i.createdAt.toISOString(),
  };
}

function mapExpense(e: {
  id: string;
  shopId: string;
  categoryId: string;
  category: string;
  categoryColor: string;
  label: string;
  amount: number;
  date: string;
  createdAt: Date;
}): Expense {
  return {
    id: e.id,
    shopId: e.shopId,
    categoryId: e.categoryId,
    category: e.category,
    categoryColor: e.categoryColor,
    title: undefined as unknown as never,
    label: e.label,
    amount: e.amount,
    date: e.date,
    createdAt: e.createdAt.toISOString(),
  } as Expense;
}

class PrismaUserRepository implements UserRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async findById(id: string): Promise<User | null> {
    const row = await this.prisma.user.findUnique({ where: { id } });
    return row ? mapUser(row) : null;
  }

  async findByEmail(email: string): Promise<User | null> {
    const row = await this.prisma.user.findUnique({
      where: { email: email.trim().toLowerCase() },
    });
    return row ? mapUser(row) : null;
  }

  async create(
    data: Omit<User, 'id' | 'createdAt' | 'language'> & { language?: LanguageCode },
  ): Promise<User> {
    const row = await this.prisma.user.create({
      data: {
        name: data.name,
        email: data.email.trim().toLowerCase(),
        passwordHash: data.passwordHash,
        language: data.language ?? 'en',
      },
    });
    return mapUser(row);
  }

  async updateLanguage(id: string, language: LanguageCode): Promise<User | null> {
    try {
      const row = await this.prisma.user.update({
        where: { id },
        data: { language },
      });
      return mapUser(row);
    } catch {
      return null;
    }
  }

  async deleteById(id: string): Promise<boolean> {
    try {
      await this.prisma.user.delete({ where: { id } });
      return true;
    } catch {
      return false;
    }
  }
}

class PrismaShopRepository implements ShopRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async findByUserId(userId: string): Promise<Shop | null> {
    const row = await this.prisma.shop.findUnique({ where: { userId } });
    return row ? mapShop(row) : null;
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
    const existing = await this.prisma.shop.findUnique({ where: { userId } });
    if (existing) {
      const updated = await this.prisma.shop.update({
        where: { userId },
        data: {
          name: data.name,
          type: data.type,
          customType: data.customType,
          openingBalance: data.openingBalance,
        },
      });
      return { shop: mapShop(updated), isNew: false };
    }

    const created = await this.prisma.shop.create({
      data: {
        userId,
        name: data.name,
        type: data.type,
        customType: data.customType,
        openingBalance: data.openingBalance,
      },
    });
    return { shop: mapShop(created), isNew: true };
  }
}

class PrismaExpenseCategoryRepository implements ExpenseCategoryRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async listByShopId(shopId: string): Promise<ExpenseCategory[]> {
    const rows = await this.prisma.expenseCategory.findMany({
      where: { shopId, archivedAt: null },
      orderBy: { createdAt: 'asc' },
    });
    return rows.map(mapCategory);
  }

  async findByIdAndShopId(id: string, shopId: string): Promise<ExpenseCategory | null> {
    const row = await this.prisma.expenseCategory.findFirst({
      where: { id, shopId, archivedAt: null },
    });
    return row ? mapCategory(row) : null;
  }

  async findByNameInsensitive(
    shopId: string,
    name: string,
  ): Promise<ExpenseCategory | null> {
    const row = await this.prisma.expenseCategory.findFirst({
      where: {
        shopId,
        archivedAt: null,
        name: { equals: name.trim(), mode: 'insensitive' },
      },
    });
    return row ? mapCategory(row) : null;
  }

  async seedDefaults(shopId: string): Promise<ExpenseCategory[]> {
    const existing = await this.listByShopId(shopId);
    if (existing.length > 0) return existing;

    const created: ExpenseCategory[] = [];
    for (const def of DEFAULT_CATEGORIES) {
      const row = await this.prisma.expenseCategory.create({
        data: {
          shopId,
          name: def.name,
          color: def.color,
          systemKey: def.systemKey,
        },
      });
      created.push(mapCategory(row));
    }
    return created;
  }

  async create(
    shopId: string,
    data: { name: string; color: string; systemKey?: string | null },
  ): Promise<ExpenseCategory> {
    const row = await this.prisma.expenseCategory.create({
      data: {
        shopId,
        name: data.name.trim(),
        color: data.color,
        systemKey: data.systemKey ?? null,
      },
    });
    return mapCategory(row);
  }

  async updateByIdAndShopId(
    id: string,
    shopId: string,
    patch: Partial<{ name: string; color: string }>,
  ): Promise<ExpenseCategory | null> {
    const existing = await this.findByIdAndShopId(id, shopId);
    if (!existing) return null;
    const row = await this.prisma.expenseCategory.update({
      where: { id },
      data: {
        ...(patch.name !== undefined ? { name: patch.name.trim() } : {}),
        ...(patch.color !== undefined ? { color: patch.color } : {}),
      },
    });
    return mapCategory(row);
  }

  async archiveByIdAndShopId(id: string, shopId: string): Promise<boolean> {
    const result = await this.prisma.expenseCategory.updateMany({
      where: { id, shopId, archivedAt: null },
      data: { archivedAt: new Date() },
    });
    return result.count > 0;
  }
}

class PrismaCustomerRepository implements CustomerRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async listByShopId(shopId: string): Promise<Customer[]> {
    const rows = await this.prisma.customer.findMany({
      where: { shopId },
      orderBy: { name: 'asc' },
    });
    return rows.map(mapCustomer);
  }

  async findByIdAndShopId(id: string, shopId: string): Promise<Customer | null> {
    const row = await this.prisma.customer.findFirst({
      where: { id, shopId },
    });
    return row ? mapCustomer(row) : null;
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
    const row = await this.prisma.customer.create({
      data: {
        shopId,
        name: data.name,
        phone: data.phone,
        group: data.group,
        agreedToOffers: data.agreedToOffers,
      },
    });
    return mapCustomer(row);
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
    const existing = await this.findByIdAndShopId(id, shopId);
    if (!existing) return null;
    const row = await this.prisma.customer.update({
      where: { id },
      data: patch,
    });
    return mapCustomer(row);
  }
}

class PrismaInvoiceRepository implements InvoiceRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async listByShopId(shopId: string): Promise<Invoice[]> {
    const rows = await this.prisma.invoice.findMany({
      where: { shopId },
      orderBy: { createdAt: 'desc' },
    });
    return rows.map(mapInvoice);
  }

  async findByIdAndShopId(id: string, shopId: string): Promise<Invoice | null> {
    const row = await this.prisma.invoice.findFirst({
      where: { id, shopId },
    });
    return row ? mapInvoice(row) : null;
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
    const row = await this.prisma.invoice.create({
      data: {
        shopId,
        customerName: data.customerName,
        amount: data.amount,
        dueDate: data.dueDate,
        note: data.note,
        paidAt: null,
      },
    });
    return mapInvoice(row);
  }

  async markPaidByIdAndShopId(
    id: string,
    shopId: string,
    paidAt: string,
  ): Promise<Invoice | null> {
    const existing = await this.findByIdAndShopId(id, shopId);
    if (!existing) return null;
    const row = await this.prisma.invoice.update({
      where: { id },
      data: { paidAt: existing.paidAt ? new Date(existing.paidAt) : new Date(paidAt) },
    });
    return mapInvoice(row);
  }
}

class PrismaExpenseRepository implements ExpenseRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async listByShopId(shopId: string): Promise<Expense[]> {
    const rows = await this.prisma.expense.findMany({
      where: { shopId },
      orderBy: { date: 'desc' },
    });
    return rows.map(mapExpense);
  }

  async findByIdAndShopId(id: string, shopId: string): Promise<Expense | null> {
    const row = await this.prisma.expense.findFirst({
      where: { id, shopId },
    });
    return row ? mapExpense(row) : null;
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
    const row = await this.prisma.expense.create({
      data: {
        shopId,
        label: data.label,
        amount: data.amount,
        categoryId: data.categoryId,
        category: data.category,
        categoryColor: data.categoryColor,
        date: data.date,
      },
    });
    return mapExpense(row);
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
    const existing = await this.findByIdAndShopId(id, shopId);
    if (!existing) return null;
    const row = await this.prisma.expense.update({
      where: { id },
      data: patch,
    });
    return mapExpense(row);
  }

  async deleteByIdAndShopId(id: string, shopId: string): Promise<boolean> {
    const result = await this.prisma.expense.deleteMany({
      where: { id, shopId },
    });
    return result.count > 0;
  }

  async countByCategoryId(shopId: string, categoryId: string): Promise<number> {
    return this.prisma.expense.count({
      where: { shopId, categoryId },
    });
  }

  async reassignCategory(
    shopId: string,
    fromCategoryId: string,
    toCategory: ExpenseCategory,
  ): Promise<void> {
    await this.prisma.expense.updateMany({
      where: { shopId, categoryId: fromCategoryId },
      data: {
        categoryId: toCategory.id,
        category: toCategory.name,
        categoryColor: toCategory.color,
      },
    });
  }

  async syncCategoryMetadata(
    shopId: string,
    category: ExpenseCategory,
  ): Promise<void> {
    await this.prisma.expense.updateMany({
      where: { shopId, categoryId: category.id },
      data: {
        category: category.name,
        categoryColor: category.color,
      },
    });
  }

  async getMonthlySummary(
    shopId: string,
    month: string,
    previousMonth: string,
  ): Promise<ExpenseMonthlySummary> {
    const [grouped, currAgg, prevAgg] = await Promise.all([
      this.prisma.expense.groupBy({
        by: ['categoryId', 'category', 'categoryColor'],
        where: { shopId, date: { startsWith: month } },
        _sum: { amount: true },
      }),
      this.prisma.expense.aggregate({
        where: { shopId, date: { startsWith: month } },
        _sum: { amount: true },
        _count: { _all: true },
      }),
      this.prisma.expense.aggregate({
        where: { shopId, date: { startsWith: previousMonth } },
        _sum: { amount: true },
      }),
    ]);

    const total = currAgg._sum.amount ?? 0;
    const count = currAgg._count._all;
    const previousMonthTotal = prevAgg._sum.amount ?? 0;

    const byCategory: CategoryTotal[] = grouped
      .map((g) => {
        const catTotal = g._sum.amount ?? 0;
        return {
          categoryId: g.categoryId,
          name: g.category,
          color: g.categoryColor,
          total: catTotal,
          percent: total > 0 ? Math.round((catTotal / total) * 100) : 0,
        };
      })
      .sort((a, b) => b.total - a.total);

    return {
      month,
      total,
      count,
      previousMonthTotal,
      byCategory,
    };
  }

  async getYearlyReport(
    shopId: string,
    year: string,
    previousYear: string,
  ): Promise<YearlyReport> {
    const [catGrouped, monthExpRows, prevYearAgg, paidInvoices] = await Promise.all([
      this.prisma.expense.groupBy({
        by: ['categoryId', 'category', 'categoryColor'],
        where: { shopId, date: { startsWith: `${year}-` } },
        _sum: { amount: true },
      }),
      this.prisma.expense.groupBy({
        by: ['date'],
        where: { shopId, date: { startsWith: `${year}-` } },
        _sum: { amount: true },
      }),
      this.prisma.expense.aggregate({
        where: { shopId, date: { startsWith: `${previousYear}-` } },
        _sum: { amount: true },
      }),
      this.prisma.invoice.findMany({
        where: { shopId, paidAt: { not: null } },
        select: { amount: true, paidAt: true },
      }),
    ]);

    const months: YearlyMonthRow[] = Array.from({ length: 12 }, (_, idx) => ({
      month: `${year}-${String(idx + 1).padStart(2, '0')}`,
      moneyIn: 0,
      moneyOut: 0,
      net: 0,
    }));

    for (const row of monthExpRows) {
      const mIdx = Number(row.date.slice(5, 7)) - 1;
      if (mIdx >= 0 && mIdx < 12) {
        months[mIdx].moneyOut += row._sum.amount ?? 0;
      }
    }

    for (const inv of paidInvoices) {
      if (!inv.paidAt) continue;
      const paidIso = getKolkataTodayISO(inv.paidAt);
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

    const byCategory: CategoryTotal[] = catGrouped
      .map((g) => {
        const catTotal = g._sum.amount ?? 0;
        return {
          categoryId: g.categoryId,
          name: g.category,
          color: g.categoryColor,
          total: catTotal,
          percent: totalOut > 0 ? Math.round((catTotal / totalOut) * 100) : 0,
        };
      })
      .sort((a, b) => b.total - a.total);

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
      byCategory,
      previousYearMoneyOut: prevYearAgg._sum.amount ?? 0,
    };
  }
}

class PrismaOfferLogRepository implements OfferLogRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async listByShopId(shopId: string): Promise<OfferLog[]> {
    const rows = await this.prisma.offerLog.findMany({
      where: { shopId },
      orderBy: { sentAt: 'desc' },
    });
    return rows.map((r) => ({
      id: r.id,
      shopId: r.shopId,
      customerId: r.customerId,
      message: r.message,
      sentAt: r.sentAt.toISOString(),
    }));
  }

  async findLatestByCustomerIdAndShopId(
    customerId: string,
    shopId: string,
  ): Promise<OfferLog | null> {
    const row = await this.prisma.offerLog.findFirst({
      where: { customerId, shopId },
      orderBy: { sentAt: 'desc' },
    });
    if (!row) return null;
    return {
      id: row.id,
      shopId: row.shopId,
      customerId: row.customerId,
      message: row.message,
      sentAt: row.sentAt.toISOString(),
    };
  }

  async create(
    shopId: string,
    data: { customerId: string; message: string },
  ): Promise<OfferLog> {
    const row = await this.prisma.offerLog.create({
      data: {
        shopId,
        customerId: data.customerId,
        message: data.message,
      },
    });
    return {
      id: row.id,
      shopId: row.shopId,
      customerId: row.customerId,
      message: row.message,
      sentAt: row.sentAt.toISOString(),
    };
  }
}

export function createPrismaRepositories(prisma: PrismaClient): Repositories {
  return {
    users: new PrismaUserRepository(prisma),
    shops: new PrismaShopRepository(prisma),
    expenseCategories: new PrismaExpenseCategoryRepository(prisma),
    customers: new PrismaCustomerRepository(prisma),
    invoices: new PrismaInvoiceRepository(prisma),
    expenses: new PrismaExpenseRepository(prisma),
    offerLogs: new PrismaOfferLogRepository(prisma),
  };
}

export async function checkPrismaHealth(prisma: PrismaClient): Promise<boolean> {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return true;
  } catch {
    return false;
  }
}
