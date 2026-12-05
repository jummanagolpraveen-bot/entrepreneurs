import type {
  ExpenseRepository,
  InvoiceRepository,
} from '../repositories/interfaces.js';
import type { DashboardSummary } from '../types.js';
import { getKolkataTodayISO } from '../utils/date.js';
import { isInvoiceOverdue } from './invoice.service.js';
import type { ShopService } from './shop.service.js';

export class DashboardService {
  constructor(
    private readonly invoices: InvoiceRepository,
    private readonly expenses: ExpenseRepository,
    private readonly shopService: ShopService,
  ) {}

  async getSummary(
    userId: string,
    now: Date = new Date(),
  ): Promise<DashboardSummary> {
    const shop = await this.shopService.requireShop(userId);
    const [allInvoices, allExpenses] = await Promise.all([
      this.invoices.listByShopId(shop.id),
      this.expenses.listByShopId(shop.id),
    ]);

    const todayIso = getKolkataTodayISO(now);
    const currentMonth = todayIso.slice(0, 7);

    const paidTotal = allInvoices
      .filter((inv) => inv.paidAt !== null)
      .reduce((sum, inv) => sum + inv.amount, 0);

    const waitingToReceive = allInvoices
      .filter((inv) => inv.paidAt === null)
      .reduce((sum, inv) => sum + inv.amount, 0);

    const totalExpenses = allExpenses.reduce((sum, exp) => sum + exp.amount, 0);

    const spentThisMonth = allExpenses
      .filter((exp) => exp.date.startsWith(currentMonth))
      .reduce((sum, exp) => sum + exp.amount, 0);

    const cashInHand = shop.openingBalance + paidTotal - totalExpenses;

    const runwayMonths =
      spentThisMonth === 0
        ? null
        : cashInHand <= 0
          ? 0
          : Math.round((cashInHand / spentThisMonth) * 10) / 10;

    const overdueInvoices = allInvoices
      .filter((inv) => isInvoiceOverdue(inv, todayIso))
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate));

    return {
      cashInHand,
      waitingToReceive,
      spentThisMonth,
      runwayMonths,
      overdueInvoices,
    };
  }
}
