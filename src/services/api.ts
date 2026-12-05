import type {
  Customer,
  CustomerGroup,
  Expense,
  ExpenseCategoryItem,
  ExpenseMonthlySummary,
  Invoice,
  LanguageCode,
  OfferLog,
  Shop,
  ShopType,
  User,
  YearlyReport,
} from '../types';

const API_BASE =
  (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/$/, '') ??
  (import.meta.env.PROD ? '/api' : 'http://localhost:4000/api');

const TOKEN_KEY = 'cash_runway_jwt';

let unauthorizedHandler: (() => void) | null = null;

export function setUnauthorizedHandler(handler: (() => void) | null): void {
  unauthorizedHandler = handler;
}

export class ApiError extends Error {
  public readonly status: number;
  public readonly code: string;
  public readonly fields?: Record<string, string>;

  constructor(
    status: number,
    code: string,
    message: string,
    fields?: Record<string, string>,
  ) {
    super(message);
    this.status = status;
    this.code = code;
    this.fields = fields;
  }
}

function getToken(): string | null {
  try {
    return window.localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

function setToken(token: string | null): void {
  try {
    if (token) window.localStorage.setItem(TOKEN_KEY, token);
    else window.localStorage.removeItem(TOKEN_KEY);
  } catch {
    // ignore
  }
}

interface BackendErrorResponse {
  error?: {
    code?: string;
    message?: string;
    fields?: Record<string, string>;
  };
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers = new Headers(init.headers);
  if (!headers.has('Content-Type') && init.body) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers,
    cache: 'no-store',
  });

  if (res.status === 401) {
    setToken(null);
    if (unauthorizedHandler && !path.startsWith('/auth/login') && !path.startsWith('/auth/signup')) {
      unauthorizedHandler();
    }
  }

  if (res.status === 204) {
    return undefined as T;
  }

  const data = (await res.json().catch(() => ({}))) as T & BackendErrorResponse;

  if (!res.ok) {
    const errObj = data?.error;
    const code = errObj?.code ?? 'UNKNOWN_ERROR';
    const message = errObj?.message ?? `Request failed (${res.status})`;
    throw new ApiError(res.status, code, message, errObj?.fields);
  }

  return data;
}

// --- Backend DTO mappers ---

interface BackendUser {
  id: string;
  name: string;
  email: string;
  language?: LanguageCode;
  createdAt: string;
}

interface BackendInvoice {
  id: string;
  shopId: string;
  customerName: string;
  amount: number;
  dueDate: string;
  note: string | null;
  paidAt: string | null;
  createdAt: string;
}

interface BackendExpense {
  id: string;
  shopId: string;
  categoryId: string;
  category: string;
  categoryColor: string;
  label: string;
  amount: number;
  date: string;
  createdAt: string;
}

interface BackendCustomer {
  id: string;
  shopId: string;
  name: string;
  phone: string;
  group: "Men's wear" | "Women's wear" | 'Kids' | 'Bridal' | 'Other';
  agreedToOffers: boolean;
  createdAt: string;
}

interface BackendOfferLog {
  id: string;
  shopId: string;
  customerId: string;
  message: string;
  sentAt: string;
}

function mapUser(u: BackendUser): User {
  return {
    id: u.id,
    name: u.name,
    phone: '',
    email: u.email,
    language: u.language ?? 'en',
    createdAt: u.createdAt,
  };
}

function mapInvoice(i: BackendInvoice, customers: Customer[] = []): Invoice {
  const matched = customers.find(
    (c) => c.name.toLowerCase() === i.customerName.toLowerCase(),
  );
  return {
    id: i.id,
    shopId: i.shopId,
    customerId: matched?.id ?? i.id,
    customerName: i.customerName,
    customerPhone: matched?.phone ?? '',
    amount: i.amount,
    dueDate: i.dueDate,
    status: i.paidAt ? 'paid' : 'unpaid',
    paidAt: i.paidAt ?? undefined,
    note: i.note ?? undefined,
    createdAt: i.createdAt,
  };
}

function mapExpense(e: BackendExpense): Expense {
  return {
    id: e.id,
    shopId: e.shopId,
    categoryId: e.categoryId,
    category: e.category,
    categoryColor: e.categoryColor,
    title: e.label,
    amount: e.amount,
    date: e.date,
    createdAt: e.createdAt,
  };
}

function toBackendGroup(
  group: CustomerGroup,
): "Men's wear" | "Women's wear" | 'Kids' | 'Bridal' | 'Other' {
  return group === 'General' ? 'Other' : group;
}

function fromBackendGroup(
  group: "Men's wear" | "Women's wear" | 'Kids' | 'Bridal' | 'Other',
): CustomerGroup {
  return group === 'Other' ? 'General' : group;
}

function mapCustomer(c: BackendCustomer): Customer {
  return {
    id: c.id,
    shopId: c.shopId,
    name: c.name,
    phone: c.phone,
    group: fromBackendGroup(c.group),
    agreedToOffers: c.agreedToOffers,
    createdAt: c.createdAt,
  };
}

function mapOfferLog(o: BackendOfferLog, customers: Customer[] = []): OfferLog {
  const matched = customers.find((c) => c.id === o.customerId);
  return {
    id: o.id,
    shopId: o.shopId,
    customerId: o.customerId,
    customerName: matched?.name ?? 'Customer',
    group: matched?.group ?? 'All',
    message: o.message,
    sentAt: o.sentAt,
  };
}

// ============================================================================
// Auth & Session
// ============================================================================

export async function login(params: {
  email: string;
  password: string;
}): Promise<{ user: User; shop: Shop | null }> {
  const res = await request<{ token: string; user: BackendUser }>('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: params.email, password: params.password }),
  });
  setToken(res.token);
  const shop = await getShop().catch(() => null);
  return { user: mapUser(res.user), shop };
}

export async function signup(params: {
  name: string;
  email: string;
  password: string;
}): Promise<{ user: User; shop: null }> {
  const res = await request<{ token: string; user: BackendUser }>('/auth/signup', {
    method: 'POST',
    body: JSON.stringify({
      name: params.name,
      email: params.email,
      password: params.password,
    }),
  });
  setToken(res.token);
  return { user: mapUser(res.user), shop: null };
}

export async function logoutSession(): Promise<void> {
  setToken(null);
}

export async function getSessionUser(): Promise<User | null> {
  if (!getToken()) return null;
  try {
    const res = await request<{ user: BackendUser }>('/auth/me');
    return mapUser(res.user);
  } catch {
    setToken(null);
    return null;
  }
}

export async function updateUserLanguage(language: LanguageCode): Promise<User> {
  const res = await request<{ user: BackendUser }>('/auth/me', {
    method: 'PATCH',
    body: JSON.stringify({ language }),
  });
  return mapUser(res.user);
}

export async function deleteAccount(password: string): Promise<void> {
  await request<void>('/auth/me', {
    method: 'DELETE',
    body: JSON.stringify({ password }),
  });
  setToken(null);
}

// ============================================================================
// Shop
// ============================================================================

export async function getShop(): Promise<Shop | null> {
  const res = await request<{ shop: Shop | null }>('/shop');
  return res.shop;
}

export async function updateShop(params: {
  name: string;
  type: ShopType;
  customType?: string | null;
  openingBalance: number;
}): Promise<Shop> {
  const res = await request<{ shop: Shop }>('/shop', {
    method: 'PUT',
    body: JSON.stringify(params),
  });
  return res.shop;
}

// ============================================================================
// Invoices
// ============================================================================

export async function listInvoices(): Promise<Invoice[]> {
  const [invRes, custs] = await Promise.all([
    request<{ invoices: BackendInvoice[] }>('/invoices?status=all'),
    listCustomers().catch(() => [] as Customer[]),
  ]);
  return invRes.invoices.map((i) => mapInvoice(i, custs));
}

export async function createInvoice(params: {
  customerId: string;
  amount: number;
  dueDate: string;
  note?: string;
}): Promise<Invoice> {
  const custs = await listCustomers();
  const customer = custs.find((c) => c.id === params.customerId);
  const res = await request<{ invoice: BackendInvoice }>('/invoices', {
    method: 'POST',
    body: JSON.stringify({
      customerName: customer?.name ?? 'Customer',
      amount: params.amount,
      dueDate: params.dueDate,
      note: params.note ?? null,
    }),
  });
  return mapInvoice(res.invoice, custs);
}

export async function markInvoicePaid(invoiceId: string): Promise<Invoice> {
  const res = await request<{ invoice: BackendInvoice }>(
    `/invoices/${invoiceId}/pay`,
    { method: 'PATCH' },
  );
  const custs = await listCustomers().catch(() => [] as Customer[]);
  return mapInvoice(res.invoice, custs);
}

// ============================================================================
// Expense Categories & Expenses & Reports
// ============================================================================

export async function listExpenseCategories(): Promise<ExpenseCategoryItem[]> {
  const res = await request<{ categories: ExpenseCategoryItem[] }>(
    '/expense-categories',
  );
  return res.categories;
}

export async function createExpenseCategory(params: {
  name: string;
  color: string;
}): Promise<ExpenseCategoryItem> {
  const res = await request<{ category: ExpenseCategoryItem }>(
    '/expense-categories',
    {
      method: 'POST',
      body: JSON.stringify(params),
    },
  );
  return res.category;
}

export async function updateExpenseCategory(
  categoryId: string,
  patch: Partial<{ name: string; color: string }>,
): Promise<ExpenseCategoryItem> {
  const res = await request<{ category: ExpenseCategoryItem }>(
    `/expense-categories/${categoryId}`,
    {
      method: 'PATCH',
      body: JSON.stringify(patch),
    },
  );
  return res.category;
}

export async function deleteExpenseCategory(
  categoryId: string,
  reassignTo?: string,
): Promise<void> {
  const qs = reassignTo ? `?reassignTo=${encodeURIComponent(reassignTo)}` : '';
  await request<void>(`/expense-categories/${categoryId}${qs}`, {
    method: 'DELETE',
  });
}

export async function listExpenses(month?: string): Promise<Expense[]> {
  const qs = month ? `?month=${encodeURIComponent(month)}` : '';
  const res = await request<{ expenses: BackendExpense[] }>(`/expenses${qs}`);
  return res.expenses.map(mapExpense);
}

export async function createExpense(params: {
  title: string;
  amount: number;
  categoryId?: string;
  category?: string;
  date: string;
}): Promise<Expense> {
  const res = await request<{ expense: BackendExpense }>('/expenses', {
    method: 'POST',
    body: JSON.stringify({
      label: params.title,
      amount: params.amount,
      ...(params.categoryId ? { categoryId: params.categoryId } : {}),
      ...(params.category ? { category: params.category } : {}),
      date: params.date,
    }),
  });
  return mapExpense(res.expense);
}

export async function updateExpense(
  expenseId: string,
  patch: Partial<{
    title: string;
    amount: number;
    categoryId: string;
    date: string;
  }>,
): Promise<Expense> {
  const res = await request<{ expense: BackendExpense }>(
    `/expenses/${expenseId}`,
    {
      method: 'PATCH',
      body: JSON.stringify({
        ...(patch.title !== undefined ? { label: patch.title } : {}),
        ...(patch.amount !== undefined ? { amount: patch.amount } : {}),
        ...(patch.categoryId !== undefined ? { categoryId: patch.categoryId } : {}),
        ...(patch.date !== undefined ? { date: patch.date } : {}),
      }),
    },
  );
  return mapExpense(res.expense);
}

export async function deleteExpense(expenseId: string): Promise<void> {
  await request<void>(`/expenses/${expenseId}`, { method: 'DELETE' });
}

export async function getExpenseSummary(month?: string): Promise<ExpenseMonthlySummary> {
  const qs = month ? `?month=${encodeURIComponent(month)}` : '';
  return request<ExpenseMonthlySummary>(`/expenses/summary${qs}`);
}

export async function getYearlyReport(year?: string): Promise<YearlyReport> {
  const qs = year ? `?year=${encodeURIComponent(year)}` : '';
  return request<YearlyReport>(`/reports/yearly${qs}`);
}

// ============================================================================
// Customers
// ============================================================================

export async function listCustomers(): Promise<Customer[]> {
  const res = await request<{ customers: BackendCustomer[] }>('/customers');
  return res.customers.map(mapCustomer);
}

export async function createCustomer(params: {
  name: string;
  phone: string;
  group: CustomerGroup;
  agreedToOffers: boolean;
}): Promise<Customer> {
  const res = await request<{ customer: BackendCustomer }>('/customers', {
    method: 'POST',
    body: JSON.stringify({
      name: params.name,
      phone: params.phone,
      group: toBackendGroup(params.group),
      agreedToOffers: params.agreedToOffers,
    }),
  });
  return mapCustomer(res.customer);
}

export async function updateCustomer(
  customerId: string,
  patch: Partial<Pick<Customer, 'name' | 'phone' | 'group' | 'agreedToOffers'>>,
): Promise<Customer> {
  const payload: Record<string, unknown> = { ...patch };
  if (patch.group) {
    payload.group = toBackendGroup(patch.group);
  }
  const res = await request<{ customer: BackendCustomer }>(
    `/customers/${customerId}`,
    {
      method: 'PATCH',
      body: JSON.stringify(payload),
    },
  );
  return mapCustomer(res.customer);
}

// ============================================================================
// Offer Logs
// ============================================================================

export async function listOfferLogs(): Promise<OfferLog[]> {
  const [res, custs] = await Promise.all([
    request<{ offerLogs: BackendOfferLog[] }>('/offer-logs'),
    listCustomers().catch(() => [] as Customer[]),
  ]);
  return res.offerLogs.map((o) => mapOfferLog(o, custs));
}

export async function createOfferLog(params: {
  customerId: string;
  customerName: string;
  group: CustomerGroup | 'All';
  message: string;
}): Promise<OfferLog> {
  const res = await request<{ offerLog: BackendOfferLog }>('/offer-logs', {
    method: 'POST',
    body: JSON.stringify({
      customerId: params.customerId,
      message: params.message,
    }),
  });
  return {
    id: res.offerLog.id,
    shopId: res.offerLog.shopId,
    customerId: res.offerLog.customerId,
    customerName: params.customerName,
    group: params.group,
    message: res.offerLog.message,
    sentAt: res.offerLog.sentAt,
  };
}
