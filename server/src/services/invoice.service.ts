import { AppError } from '../middleware/errorHandler.js';
import type { InvoiceRepository } from '../repositories/interfaces.js';
import type { Invoice } from '../types.js';
import { getKolkataTodayISO } from '../utils/date.js';
import type { ShopService } from './shop.service.js';

export type InvoiceStatusFilter = 'all' | 'unpaid' | 'overdue' | 'paid';

export function toISODate(date: Date = new Date()): string {
  return getKolkataTodayISO(date);
}

export function isInvoiceOverdue(invoice: Invoice, todayIso: string): boolean {
  return invoice.paidAt === null && invoice.dueDate < todayIso;
}

export class InvoiceService {
  constructor(
    private readonly invoices: InvoiceRepository,
    private readonly shopService: ShopService,
  ) {}

  async listInvoices(
    userId: string,
    status: InvoiceStatusFilter = 'all',
    todayIso: string = toISODate(),
  ): Promise<Invoice[]> {
    const shop = await this.shopService.requireShop(userId);
    const all = await this.invoices.listByShopId(shop.id);

    switch (status) {
      case 'paid':
        return all.filter((inv) => inv.paidAt !== null);
      case 'unpaid':
        return all.filter((inv) => inv.paidAt === null);
      case 'overdue':
        return all.filter((inv) => isInvoiceOverdue(inv, todayIso));
      case 'all':
      default:
        return all;
    }
  }

  async createInvoice(
    userId: string,
    data: {
      customerName: string;
      amount: number;
      dueDate: string;
      note?: string | null;
    },
  ): Promise<Invoice> {
    const shop = await this.shopService.requireShop(userId);
    return this.invoices.create(shop.id, {
      customerName: data.customerName,
      amount: data.amount,
      dueDate: data.dueDate,
      note: data.note ?? null,
    });
  }

  async markInvoicePaid(userId: string, invoiceId: string): Promise<Invoice> {
    const shop = await this.shopService.requireShop(userId);
    const updated = await this.invoices.markPaidByIdAndShopId(
      invoiceId,
      shop.id,
      new Date().toISOString(),
    );
    if (!updated) {
      throw new AppError(404, 'INVOICE_NOT_FOUND', 'Invoice not found.');
    }
    return updated;
  }
}
