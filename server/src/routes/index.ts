import { Router } from 'express';
import { AuthController } from '../controllers/auth.controller.js';
import { CategoryController } from '../controllers/category.controller.js';
import { CustomerController } from '../controllers/customer.controller.js';
import { DashboardController } from '../controllers/dashboard.controller.js';
import { ExpenseController } from '../controllers/expense.controller.js';
import { InvoiceController } from '../controllers/invoice.controller.js';
import { OfferController } from '../controllers/offer.controller.js';
import { ShopController } from '../controllers/shop.controller.js';
import { createAuthMiddleware } from '../middleware/auth.js';
import { createAuthRateLimiter } from '../middleware/rateLimit.js';
import { validate } from '../middleware/validate.js';
import type { Repositories } from '../repositories/interfaces.js';
import {
  deleteMeSchema,
  loginSchema,
  signupSchema,
  updateMeSchema,
} from '../schemas/auth.schema.js';
import {
  createCategorySchema,
  deleteCategoryQuerySchema,
  updateCategorySchema,
} from '../schemas/category.schema.js';
import { uuidParamSchema } from '../schemas/common.schema.js';
import {
  createCustomerSchema,
  updateCustomerSchema,
} from '../schemas/customer.schema.js';
import {
  createExpenseSchema,
  expenseSummaryQuerySchema,
  listExpensesQuerySchema,
  updateExpenseSchema,
  yearlyReportQuerySchema,
} from '../schemas/expense.schema.js';
import {
  createInvoiceSchema,
  listInvoicesQuerySchema,
} from '../schemas/invoice.schema.js';
import { createOfferLogSchema } from '../schemas/offer.schema.js';
import { updateShopSchema } from '../schemas/shop.schema.js';
import { AuthService } from '../services/auth.service.js';
import { CategoryService } from '../services/category.service.js';
import { CustomerService } from '../services/customer.service.js';
import { DashboardService } from '../services/dashboard.service.js';
import { ExpenseService } from '../services/expense.service.js';
import { InvoiceService } from '../services/invoice.service.js';
import { OfferService } from '../services/offer.service.js';
import { ShopService } from '../services/shop.service.js';

export type DbHealthStatus = 'up' | 'down' | 'memory';

export function createApiRouter(options: {
  repos: Repositories;
  jwtSecret: string;
  bcryptCost: number;
  enableRateLimit?: boolean;
  checkDbHealth?: () => Promise<DbHealthStatus>;
}): Router {
  const router = Router();
  const requireAuth = createAuthMiddleware(options.jwtSecret);
  const authLimiter = options.enableRateLimit === false
    ? (_req: unknown, _res: unknown, next: () => void) => next()
    : createAuthRateLimiter();

  // Services
  const authService = new AuthService(
    options.repos.users,
    options.jwtSecret,
    options.bcryptCost,
  );
  const shopService = new ShopService(
    options.repos.shops,
    options.repos.expenseCategories,
  );
  const categoryService = new CategoryService(
    options.repos.expenseCategories,
    options.repos.expenses,
    shopService,
  );
  const customerService = new CustomerService(options.repos.customers, shopService);
  const invoiceService = new InvoiceService(options.repos.invoices, shopService);
  const expenseService = new ExpenseService(
    options.repos.expenses,
    options.repos.expenseCategories,
    shopService,
  );
  const offerService = new OfferService(
    options.repos.offerLogs,
    options.repos.customers,
    shopService,
  );
  const dashboardService = new DashboardService(
    options.repos.invoices,
    options.repos.expenses,
    shopService,
  );

  // Controllers
  const authCtrl = new AuthController(authService);
  const shopCtrl = new ShopController(shopService);
  const categoryCtrl = new CategoryController(categoryService);
  const customerCtrl = new CustomerController(customerService);
  const invoiceCtrl = new InvoiceController(invoiceService);
  const expenseCtrl = new ExpenseController(expenseService);
  const offerCtrl = new OfferController(offerService);
  const dashboardCtrl = new DashboardController(dashboardService);

  // Health
  router.get('/health', async (_req, res) => {
    const db = options.checkDbHealth ? await options.checkDbHealth() : 'memory';
    const status = db === 'down' ? 'degraded' : 'ok';
    res.status(db === 'down' ? 503 : 200).json({ status, db });
  });

  // Auth
  router.post('/auth/signup', authLimiter, validate({ body: signupSchema }), authCtrl.signup);
  router.post('/auth/login', authLimiter, validate({ body: loginSchema }), authCtrl.login);
  router.get('/auth/me', requireAuth, authCtrl.me);
  router.patch(
    '/auth/me',
    requireAuth,
    validate({ body: updateMeSchema }),
    authCtrl.updateMe,
  );
  router.delete(
    '/auth/me',
    requireAuth,
    validate({ body: deleteMeSchema }),
    authCtrl.deleteMe,
  );

  // Shop
  router.get('/shop', requireAuth, shopCtrl.getShop);
  router.put('/shop', requireAuth, validate({ body: updateShopSchema }), shopCtrl.updateShop);

  // Customers
  router.get('/customers', requireAuth, customerCtrl.list);
  router.post(
    '/customers',
    requireAuth,
    validate({ body: createCustomerSchema }),
    customerCtrl.create,
  );
  router.patch(
    '/customers/:id',
    requireAuth,
    validate({ params: uuidParamSchema, body: updateCustomerSchema }),
    customerCtrl.update,
  );

  // Invoices
  router.get(
    '/invoices',
    requireAuth,
    validate({ query: listInvoicesQuerySchema }),
    invoiceCtrl.list,
  );
  router.post(
    '/invoices',
    requireAuth,
    validate({ body: createInvoiceSchema }),
    invoiceCtrl.create,
  );
  router.patch(
    '/invoices/:id/pay',
    requireAuth,
    validate({ params: uuidParamSchema }),
    invoiceCtrl.markPaid,
  );

  // Expense Categories
  router.get('/expense-categories', requireAuth, categoryCtrl.list);
  router.post(
    '/expense-categories',
    requireAuth,
    validate({ body: createCategorySchema }),
    categoryCtrl.create,
  );
  router.patch(
    '/expense-categories/:id',
    requireAuth,
    validate({ params: uuidParamSchema, body: updateCategorySchema }),
    categoryCtrl.update,
  );
  router.delete(
    '/expense-categories/:id',
    requireAuth,
    validate({ params: uuidParamSchema, query: deleteCategoryQuerySchema }),
    categoryCtrl.remove,
  );

  // Expenses
  router.get(
    '/expenses/summary',
    requireAuth,
    validate({ query: expenseSummaryQuerySchema }),
    expenseCtrl.summary,
  );
  router.get(
    '/expenses',
    requireAuth,
    validate({ query: listExpensesQuerySchema }),
    expenseCtrl.list,
  );
  router.post(
    '/expenses',
    requireAuth,
    validate({ body: createExpenseSchema }),
    expenseCtrl.create,
  );
  router.patch(
    '/expenses/:id',
    requireAuth,
    validate({ params: uuidParamSchema, body: updateExpenseSchema }),
    expenseCtrl.update,
  );
  router.delete(
    '/expenses/:id',
    requireAuth,
    validate({ params: uuidParamSchema }),
    expenseCtrl.remove,
  );

  // Reports
  router.get(
    '/reports/yearly',
    requireAuth,
    validate({ query: yearlyReportQuerySchema }),
    expenseCtrl.yearly,
  );

  // Offer logs
  router.get('/offer-logs', requireAuth, offerCtrl.list);
  router.post(
    '/offer-logs',
    requireAuth,
    validate({ body: createOfferLogSchema }),
    offerCtrl.create,
  );

  // Dashboard
  router.get('/dashboard/summary', requireAuth, dashboardCtrl.summary);

  return router;
}
