import { AppError } from '../middleware/errorHandler.js';
import type {
  ExpenseCategoryRepository,
  ExpenseRepository,
} from '../repositories/interfaces.js';
import {
  PRESET_CATEGORY_COLORS,
  type Expense,
  type ExpenseCategory,
  type ExpenseMonthlySummary,
  type YearlyReport,
} from '../types.js';
import { getKolkataMonthISO, getKolkataYearISO } from '../utils/date.js';
import type { ShopService } from './shop.service.js';

function getPreviousMonth(month: string): string {
  const [y, m] = month.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 2, 1));
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, '0');
  return `${yy}-${mm}`;
}

export class ExpenseService {
  constructor(
    private readonly expenses: ExpenseRepository,
    private readonly categories: ExpenseCategoryRepository,
    private readonly shopService: ShopService,
  ) {}

  private async resolveCategory(
    shopId: string,
    categoryId?: string,
    categoryName?: string,
  ): Promise<ExpenseCategory> {
    if (categoryId) {
      const found = await this.categories.findByIdAndShopId(categoryId, shopId);
      if (!found) {
        throw new AppError(404, 'CATEGORY_NOT_FOUND', 'Category not found.');
      }
      return found;
    }

    if (categoryName) {
      const existing = await this.categories.findByNameInsensitive(shopId, categoryName);
      if (existing) return existing;
      return this.categories.create(shopId, {
        name: categoryName,
        color: PRESET_CATEGORY_COLORS[7],
        systemKey: null,
      });
    }

    throw new AppError(400, 'VALIDATION_ERROR', 'Category is required.', {
      categoryId: 'Category is required.',
    });
  }

  async listExpenses(userId: string, month?: string): Promise<Expense[]> {
    const shop = await this.shopService.requireShop(userId);
    const all = await this.expenses.listByShopId(shop.id);
    if (!month) return all;
    return all.filter((exp) => exp.date.startsWith(month));
  }

  async createExpense(
    userId: string,
    data: {
      label: string;
      amount: number;
      categoryId?: string;
      category?: string;
      date: string;
    },
  ): Promise<Expense> {
    const shop = await this.shopService.requireShop(userId);
    const cat = await this.resolveCategory(shop.id, data.categoryId, data.category);
    return this.expenses.create(shop.id, {
      label: data.label,
      amount: data.amount,
      categoryId: cat.id,
      category: cat.name,
      categoryColor: cat.color,
      date: data.date,
    });
  }

  async updateExpense(
    userId: string,
    expenseId: string,
    patch: Partial<{
      label: string;
      amount: number;
      categoryId: string;
      category: string;
      date: string;
    }>,
  ): Promise<Expense> {
    const shop = await this.shopService.requireShop(userId);
    const current = await this.expenses.findByIdAndShopId(expenseId, shop.id);
    if (!current) {
      throw new AppError(404, 'EXPENSE_NOT_FOUND', 'Expense not found.');
    }

    const updateData: Parameters<ExpenseRepository['updateByIdAndShopId']>[2] = {
      ...(patch.label !== undefined ? { label: patch.label } : {}),
      ...(patch.amount !== undefined ? { amount: patch.amount } : {}),
      ...(patch.date !== undefined ? { date: patch.date } : {}),
    };

    if (patch.categoryId !== undefined || patch.category !== undefined) {
      const cat = await this.resolveCategory(shop.id, patch.categoryId, patch.category);
      updateData.categoryId = cat.id;
      updateData.category = cat.name;
      updateData.categoryColor = cat.color;
    }

    const updated = await this.expenses.updateByIdAndShopId(
      expenseId,
      shop.id,
      updateData,
    );
    if (!updated) {
      throw new AppError(404, 'EXPENSE_NOT_FOUND', 'Expense not found.');
    }
    return updated;
  }

  async deleteExpense(userId: string, expenseId: string): Promise<void> {
    const shop = await this.shopService.requireShop(userId);
    const deleted = await this.expenses.deleteByIdAndShopId(expenseId, shop.id);
    if (!deleted) {
      throw new AppError(404, 'EXPENSE_NOT_FOUND', 'Expense not found.');
    }
  }

  async getMonthlySummary(
    userId: string,
    month?: string,
  ): Promise<ExpenseMonthlySummary> {
    const shop = await this.shopService.requireShop(userId);
    const targetMonth = month ?? getKolkataMonthISO();
    const prevMonth = getPreviousMonth(targetMonth);
    return this.expenses.getMonthlySummary(shop.id, targetMonth, prevMonth);
  }

  async getYearlyReport(userId: string, year?: string): Promise<YearlyReport> {
    const shop = await this.shopService.requireShop(userId);
    const targetYear = year ?? getKolkataYearISO();
    const prevYear = String(Number(targetYear) - 1);
    return this.expenses.getYearlyReport(shop.id, targetYear, prevYear);
  }
}
