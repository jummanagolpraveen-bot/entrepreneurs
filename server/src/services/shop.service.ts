import { AppError } from '../middleware/errorHandler.js';
import type {
  ExpenseCategoryRepository,
  ShopRepository,
} from '../repositories/interfaces.js';
import type { Shop, ShopType } from '../types.js';

export class ShopService {
  constructor(
    private readonly shops: ShopRepository,
    private readonly expenseCategories?: ExpenseCategoryRepository,
  ) {}

  async getShop(userId: string): Promise<Shop | null> {
    return this.shops.findByUserId(userId);
  }

  async requireShop(userId: string): Promise<Shop> {
    const shop = await this.shops.findByUserId(userId);
    if (!shop) {
      throw new AppError(
        404,
        'SHOP_NOT_FOUND',
        'Please complete shop setup before accessing this resource.',
      );
    }
    return shop;
  }

  async updateShop(
    userId: string,
    data: {
      name: string;
      type: ShopType;
      customType?: string | null;
      openingBalance: number;
    },
  ): Promise<Shop> {
    const customType =
      data.type === 'other' ? (data.customType?.trim() || null) : null;
    const { shop, isNew } = await this.shops.upsertByUserId(userId, {
      name: data.name,
      type: data.type,
      customType,
      openingBalance: data.openingBalance,
    });
    if (isNew && this.expenseCategories) {
      await this.expenseCategories.seedDefaults(shop.id);
    }
    return shop;
  }
}
