import { AppError } from '../middleware/errorHandler.js';
import type {
  ExpenseCategoryRepository,
  ExpenseRepository,
} from '../repositories/interfaces.js';
import type { ExpenseCategory } from '../types.js';
import type { ShopService } from './shop.service.js';

export class CategoryService {
  constructor(
    private readonly categories: ExpenseCategoryRepository,
    private readonly expenses: ExpenseRepository,
    private readonly shopService: ShopService,
  ) {}

  async listCategories(userId: string): Promise<ExpenseCategory[]> {
    const shop = await this.shopService.requireShop(userId);
    const list = await this.categories.listByShopId(shop.id);
    if (list.length === 0) {
      return this.categories.seedDefaults(shop.id);
    }
    return list;
  }

  async createCategory(
    userId: string,
    data: { name: string; color: string },
  ): Promise<ExpenseCategory> {
    const shop = await this.shopService.requireShop(userId);
    const existing = await this.categories.findByNameInsensitive(shop.id, data.name);
    if (existing) {
      throw new AppError(
        409,
        'CATEGORY_EXISTS',
        'A category with this name already exists.',
        { name: 'Category already exists.' },
      );
    }
    return this.categories.create(shop.id, {
      name: data.name,
      color: data.color,
      systemKey: null,
    });
  }

  async updateCategory(
    userId: string,
    categoryId: string,
    patch: Partial<{ name: string; color: string }>,
  ): Promise<ExpenseCategory> {
    const shop = await this.shopService.requireShop(userId);
    const current = await this.categories.findByIdAndShopId(categoryId, shop.id);
    if (!current) {
      throw new AppError(404, 'CATEGORY_NOT_FOUND', 'Category not found.');
    }

    if (patch.name !== undefined) {
      const dup = await this.categories.findByNameInsensitive(shop.id, patch.name);
      if (dup && dup.id !== categoryId) {
        throw new AppError(
          409,
          'CATEGORY_EXISTS',
          'A category with this name already exists.',
          { name: 'Category already exists.' },
        );
      }
    }

    const updated = await this.categories.updateByIdAndShopId(categoryId, shop.id, patch);
    if (!updated) {
      throw new AppError(404, 'CATEGORY_NOT_FOUND', 'Category not found.');
    }

    await this.expenses.syncCategoryMetadata(shop.id, updated);
    return updated;
  }

  async deleteCategory(
    userId: string,
    categoryId: string,
    reassignTo?: string,
  ): Promise<void> {
    const shop = await this.shopService.requireShop(userId);
    const current = await this.categories.findByIdAndShopId(categoryId, shop.id);
    if (!current) {
      throw new AppError(404, 'CATEGORY_NOT_FOUND', 'Category not found.');
    }

    const usageCount = await this.expenses.countByCategoryId(shop.id, categoryId);
    if (usageCount > 0) {
      if (!reassignTo) {
        throw new AppError(
          409,
          'CATEGORY_IN_USE',
          'Category has existing expenses. Choose another category to reassign them first.',
          { reassignTo: 'Required when deleting a category in use.' },
        );
      }
      if (reassignTo === categoryId) {
        throw new AppError(
          400,
          'VALIDATION_ERROR',
          'Cannot reassign expenses to the same category being deleted.',
          { reassignTo: 'Choose a different category.' },
        );
      }
      const target = await this.categories.findByIdAndShopId(reassignTo, shop.id);
      if (!target) {
        throw new AppError(404, 'CATEGORY_NOT_FOUND', 'Target category not found.');
      }
      await this.expenses.reassignCategory(shop.id, categoryId, target);
    }

    await this.categories.archiveByIdAndShopId(categoryId, shop.id);
  }
}
