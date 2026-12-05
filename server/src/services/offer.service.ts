import { AppError } from '../middleware/errorHandler.js';
import type {
  CustomerRepository,
  OfferLogRepository,
} from '../repositories/interfaces.js';
import type { OfferLog } from '../types.js';
import type { ShopService } from './shop.service.js';

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

export class OfferService {
  constructor(
    private readonly offerLogs: OfferLogRepository,
    private readonly customers: CustomerRepository,
    private readonly shopService: ShopService,
  ) {}

  async listOfferLogs(userId: string): Promise<OfferLog[]> {
    const shop = await this.shopService.requireShop(userId);
    return this.offerLogs.listByShopId(shop.id);
  }

  async createOfferLog(
    userId: string,
    data: { customerId: string; message: string },
    now: Date = new Date(),
  ): Promise<OfferLog> {
    const shop = await this.shopService.requireShop(userId);
    const customer = await this.customers.findByIdAndShopId(data.customerId, shop.id);
    if (!customer) {
      throw new AppError(404, 'CUSTOMER_NOT_FOUND', 'Customer not found.');
    }

    if (!customer.agreedToOffers) {
      throw new AppError(
        400,
        'CONSENT_MISSING',
        'Customer has not agreed to receive offers.',
      );
    }

    const latest = await this.offerLogs.findLatestByCustomerIdAndShopId(
      customer.id,
      shop.id,
    );
    if (latest) {
      const sentMs = new Date(latest.sentAt).getTime();
      const nextAllowedMs = sentMs + SEVEN_DAYS_MS;
      if (now.getTime() < nextAllowedMs) {
        const nextAllowedAt = new Date(nextAllowedMs).toISOString();
        throw new AppError(
          429,
          'OFFER_TOO_SOON',
          `Customer was already messaged within the last 7 days. Next allowed at ${nextAllowedAt}.`,
          { nextAllowedAt },
        );
      }
    }

    return this.offerLogs.create(shop.id, {
      customerId: customer.id,
      message: data.message,
    });
  }
}
