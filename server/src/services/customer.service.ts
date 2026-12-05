import { AppError } from '../middleware/errorHandler.js';
import type { CustomerRepository } from '../repositories/interfaces.js';
import type { Customer, CustomerGroup } from '../types.js';
import type { ShopService } from './shop.service.js';

export class CustomerService {
  constructor(
    private readonly customers: CustomerRepository,
    private readonly shopService: ShopService,
  ) {}

  async listCustomers(userId: string): Promise<Customer[]> {
    const shop = await this.shopService.requireShop(userId);
    return this.customers.listByShopId(shop.id);
  }

  async createCustomer(
    userId: string,
    data: {
      name: string;
      phone: string;
      group: CustomerGroup;
      agreedToOffers: boolean;
    },
  ): Promise<Customer> {
    const shop = await this.shopService.requireShop(userId);
    return this.customers.create(shop.id, data);
  }

  async updateCustomer(
    userId: string,
    customerId: string,
    patch: Partial<{
      name: string;
      phone: string;
      group: CustomerGroup;
      agreedToOffers: boolean;
    }>,
  ): Promise<Customer> {
    const shop = await this.shopService.requireShop(userId);
    const updated = await this.customers.updateByIdAndShopId(customerId, shop.id, patch);
    if (!updated) {
      throw new AppError(404, 'CUSTOMER_NOT_FOUND', 'Customer not found.');
    }
    return updated;
  }
}
