import type {
  Customer,
  CustomerGroup,
  Expense,
  ExpenseCategory,
  ExpenseMonthlySummary,
  Invoice,
  LanguageCode,
  OfferLog,
  Shop,
  ShopType,
  User,
  YearlyReport,
} from '../types.js';

export interface UserRepository {
  findById(id: string): Promise<User | null>;
  findByEmail(email: string): Promise<User | null>;
  create(
    data: Omit<User, 'id' | 'createdAt' | 'language'> & { language?: LanguageCode },
  ): Promise<User>;
  updateLanguage(id: string, language: LanguageCode): Promise<User | null>;
  deleteById(id: string): Promise<boolean>;
}

export interface ShopRepository {
  findByUserId(userId: string): Promise<Shop | null>;
  upsertByUserId(
    userId: string,
    data: {
      name: string;
      type: ShopType;
      customType: string | null;
      openingBalance: number;
    },
  ): Promise<{ shop: Shop; isNew: boolean }>;
}

export interface ExpenseCategoryRepository {
  listByShopId(shopId: string): Promise<ExpenseCategory[]>;
  findByIdAndShopId(id: string, shopId: string): Promise<ExpenseCategory | null>;
  findByNameInsensitive(shopId: string, name: string): Promise<ExpenseCategory | null>;
  seedDefaults(shopId: string): Promise<ExpenseCategory[]>;
  create(
    shopId: string,
    data: { name: string; color: string; systemKey?: string | null },
  ): Promise<ExpenseCategory>;
  updateByIdAndShopId(
    id: string,
    shopId: string,
    patch: Partial<{ name: string; color: string }>,
  ): Promise<ExpenseCategory | null>;
  archiveByIdAndShopId(id: string, shopId: string): Promise<boolean>;
}

export interface CustomerRepository {
  listByShopId(shopId: string): Promise<Customer[]>;
  findByIdAndShopId(id: string, shopId: string): Promise<Customer | null>;
  create(
    shopId: string,
    data: {
      name: string;
      phone: string;
      group: CustomerGroup;
      agreedToOffers: boolean;
    },
  ): Promise<Customer>;
  updateByIdAndShopId(
    id: string,
    shopId: string,
    patch: Partial<{
      name: string;
      phone: string;
      group: CustomerGroup;
      agreedToOffers: boolean;
    }>,
  ): Promise<Customer | null>;
}

export interface InvoiceRepository {
  listByShopId(shopId: string): Promise<Invoice[]>;
  findByIdAndShopId(id: string, shopId: string): Promise<Invoice | null>;
  create(
    shopId: string,
    data: {
      customerName: string;
      amount: number;
      dueDate: string;
      note: string | null;
    },
  ): Promise<Invoice>;
  markPaidByIdAndShopId(
    id: string,
    shopId: string,
    paidAt: string,
  ): Promise<Invoice | null>;
}

export interface ExpenseRepository {
  listByShopId(shopId: string): Promise<Expense[]>;
  findByIdAndShopId(id: string, shopId: string): Promise<Expense | null>;
  create(
    shopId: string,
    data: {
      label: string;
      amount: number;
      categoryId: string;
      category: string;
      categoryColor: string;
      date: string;
    },
  ): Promise<Expense>;
  updateByIdAndShopId(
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
  ): Promise<Expense | null>;
  deleteByIdAndShopId(id: string, shopId: string): Promise<boolean>;
  countByCategoryId(shopId: string, categoryId: string): Promise<number>;
  reassignCategory(
    shopId: string,
    fromCategoryId: string,
    toCategory: ExpenseCategory,
  ): Promise<void>;
  syncCategoryMetadata(
    shopId: string,
    category: ExpenseCategory,
  ): Promise<void>;
  getMonthlySummary(
    shopId: string,
    month: string,
    previousMonth: string,
  ): Promise<ExpenseMonthlySummary>;
  getYearlyReport(
    shopId: string,
    year: string,
    previousYear: string,
  ): Promise<YearlyReport>;
}

export interface OfferLogRepository {
  listByShopId(shopId: string): Promise<OfferLog[]>;
  findLatestByCustomerIdAndShopId(
    customerId: string,
    shopId: string,
  ): Promise<OfferLog | null>;
  create(
    shopId: string,
    data: {
      customerId: string;
      message: string;
    },
  ): Promise<OfferLog>;
}

export interface Repositories {
  users: UserRepository;
  shops: ShopRepository;
  expenseCategories: ExpenseCategoryRepository;
  customers: CustomerRepository;
  invoices: InvoiceRepository;
  expenses: ExpenseRepository;
  offerLogs: OfferLogRepository;
}
