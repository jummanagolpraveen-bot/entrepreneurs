import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import i18n from '../i18n';
import * as api from '../services/api';
import type {
  Customer,
  CustomerGroup,
  Expense,
  ExpenseCategoryItem,
  Invoice,
  LanguageCode,
  OfferLog,
  Shop,
  ShopType,
  ThemeMode,
  User,
} from '../types';

const PRESERVED_STORAGE_KEYS = new Set(['cash_runway_theme', 'cash_runway_lang']);

interface AppContextValue {
  user: User | null;
  shop: Shop | null;
  invoices: Invoice[];
  expenses: Expense[];
  expenseCategories: ExpenseCategoryItem[];
  customers: Customer[];
  offerLogs: OfferLog[];
  initializing: boolean;
  dataLoading: boolean;
  dataReadyForUser: boolean;
  dataError: string | null;
  theme: ThemeMode;
  language: LanguageCode;
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
  setLanguage: (lang: LanguageCode) => void;
  resetAllClientState: () => void;
  refreshAll: (expectedUserId?: string) => Promise<void>;
  loginUser: (email: string, password: string) => Promise<void>;
  signupUser: (name: string, email: string, password: string) => Promise<void>;
  logoutUser: () => Promise<void>;
  deleteAccount: (password: string) => Promise<void>;
  saveShop: (params: {
    name: string;
    type: ShopType;
    customType?: string | null;
    openingBalance: number;
  }) => Promise<Shop>;
  addInvoice: (params: {
    customerId: string;
    amount: number;
    dueDate: string;
    note?: string;
  }) => Promise<Invoice>;
  payInvoice: (invoiceId: string) => Promise<void>;
  addExpense: (params: {
    title: string;
    amount: number;
    categoryId: string;
    date: string;
  }) => Promise<Expense>;
  editExpense: (
    expenseId: string,
    patch: Partial<{ title: string; amount: number; categoryId: string; date: string }>,
  ) => Promise<Expense>;
  removeExpense: (expenseId: string) => Promise<void>;
  addCategory: (params: { name: string; color: string }) => Promise<ExpenseCategoryItem>;
  editCategory: (
    categoryId: string,
    patch: Partial<{ name: string; color: string }>,
  ) => Promise<ExpenseCategoryItem>;
  removeCategory: (categoryId: string, reassignTo?: string) => Promise<void>;
  addCustomer: (params: {
    name: string;
    phone: string;
    group: CustomerGroup;
    agreedToOffers: boolean;
  }) => Promise<Customer>;
  toggleCustomerOffers: (customerId: string, agreedToOffers: boolean) => Promise<void>;
  recordOfferSent: (params: {
    customerId: string;
    customerName: string;
    group: CustomerGroup | 'All';
    message: string;
  }) => Promise<OfferLog>;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

function clearStorageExceptPreferences(): void {
  try {
    const keysToRemove: string[] = [];
    for (let i = 0; i < window.localStorage.length; i++) {
      const k = window.localStorage.key(i);
      if (k && !PRESERVED_STORAGE_KEYS.has(k)) {
        keysToRemove.push(k);
      }
    }
    for (const k of keysToRemove) {
      window.localStorage.removeItem(k);
    }
  } catch {
    // ignore
  }
  try {
    window.sessionStorage.clear();
  } catch {
    // ignore
  }
  try {
    if ('serviceWorker' in navigator && navigator.serviceWorker.controller) {
      navigator.serviceWorker.controller.postMessage({ type: 'CLEAR_CACHES' });
    }
  } catch {
    // ignore
  }
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [shop, setShop] = useState<Shop | null>(null);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [expenseCategories, setExpenseCategories] = useState<ExpenseCategoryItem[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [offerLogs, setOfferLogs] = useState<OfferLog[]>([]);
  const [loadedForUserId, setLoadedForUserId] = useState<string | null>(null);

  const [initializing, setInitializing] = useState(true);
  const [dataLoading, setDataLoading] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);

  const [theme, setThemeState] = useState<ThemeMode>(() => {
    if (typeof window !== 'undefined') {
      const saved = window.localStorage.getItem('cash_runway_theme');
      if (saved === 'dark' || saved === 'light') return saved;
      if (window.matchMedia('(prefers-color-scheme: dark)').matches) return 'dark';
    }
    return 'light';
  });

  const [language, setLanguageState] = useState<LanguageCode>(() => {
    if (typeof window !== 'undefined') {
      const saved = window.localStorage.getItem('cash_runway_lang');
      if (saved === 'en' || saved === 'hi' || saved === 'kn') return saved;
    }
    return 'en';
  });

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      window.localStorage.setItem('cash_runway_theme', theme);
    } catch {
      // ignore
    }
  }, [theme]);

  useEffect(() => {
    document.documentElement.lang = language;
    void i18n.changeLanguage(language);
  }, [language]);

  const setTheme = useCallback((next: ThemeMode) => setThemeState(next), []);
  const toggleTheme = useCallback(
    () => setThemeState((prev) => (prev === 'dark' ? 'light' : 'dark')),
    [],
  );

  const setLanguage = useCallback(
    (lang: LanguageCode) => {
      setLanguageState(lang);
      try {
        window.localStorage.setItem('cash_runway_lang', lang);
      } catch {
        // ignore
      }
      if (user) {
        api.updateUserLanguage(lang).catch(() => {
          // ignore offline error; localStorage keeps preference
        });
      }
    },
    [user],
  );

  const resetAllClientState = useCallback(() => {
    clearStorageExceptPreferences();
    setUser(null);
    setShop(null);
    setInvoices([]);
    setExpenses([]);
    setExpenseCategories([]);
    setCustomers([]);
    setOfferLogs([]);
    setLoadedForUserId(null);
    setDataError(null);
    setDataLoading(false);
  }, []);

  useEffect(() => {
    api.setUnauthorizedHandler(() => {
      resetAllClientState();
    });
    return () => api.setUnauthorizedHandler(null);
  }, [resetAllClientState]);

  const refreshAll = useCallback(
    async (expectedUserId?: string) => {
      const targetUserId = expectedUserId ?? user?.id;
      setDataLoading(true);
      setDataError(null);
      try {
        const shopData = await api.getShop();
        setShop(shopData);

        if (!shopData) {
          setInvoices([]);
          setExpenses([]);
          setExpenseCategories([]);
          setCustomers([]);
          setOfferLogs([]);
          if (targetUserId) setLoadedForUserId(targetUserId);
          return;
        }

        const [invData, expData, catData, custData, logData] = await Promise.all([
          api.listInvoices(),
          api.listExpenses(),
          api.listExpenseCategories(),
          api.listCustomers(),
          api.listOfferLogs(),
        ]);
        setInvoices(invData);
        setExpenses(expData);
        setExpenseCategories(catData);
        setCustomers(custData);
        setOfferLogs(logData);
        if (targetUserId) setLoadedForUserId(targetUserId);
      } catch (err) {
        setDataError(err instanceof Error ? err.message : 'Failed to load shop data.');
      } finally {
        setDataLoading(false);
      }
    },
    [user?.id],
  );

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const sessionUser = await api.getSessionUser();
        if (!active) return;
        setUser(sessionUser);
        if (sessionUser?.language) {
          setLanguageState(sessionUser.language);
        }
        if (sessionUser) {
          await refreshAll(sessionUser.id);
        }
      } finally {
        if (active) setInitializing(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [refreshAll]);

  const loginUser = useCallback(
    async (email: string, password: string) => {
      resetAllClientState();
      const res = await api.login({ email, password });
      setUser(res.user);
      if (res.user.language) setLanguageState(res.user.language);
      setShop(res.shop);
      await refreshAll(res.user.id);
    },
    [resetAllClientState, refreshAll],
  );

  const signupUser = useCallback(
    async (name: string, email: string, password: string) => {
      resetAllClientState();
      const res = await api.signup({ name, email, password });
      setUser(res.user);
      setShop(null);
      setLoadedForUserId(res.user.id);
    },
    [resetAllClientState],
  );

  const logoutUser = useCallback(async () => {
    await api.logoutSession();
    resetAllClientState();
  }, [resetAllClientState]);

  const deleteAccount = useCallback(
    async (password: string) => {
      await api.deleteAccount(password);
      resetAllClientState();
    },
    [resetAllClientState],
  );

  const saveShop = useCallback(
    async (params: {
      name: string;
      type: ShopType;
      customType?: string | null;
      openingBalance: number;
    }) => {
      const updated = await api.updateShop(params);
      setShop(updated);
      await refreshAll(user?.id);
      return updated;
    },
    [refreshAll, user?.id],
  );

  const addInvoice = useCallback(
    async (params: { customerId: string; amount: number; dueDate: string; note?: string }) => {
      const created = await api.createInvoice(params);
      setInvoices((prev) => [created, ...prev]);
      return created;
    },
    [],
  );

  const payInvoice = useCallback(async (invoiceId: string) => {
    const updated = await api.markInvoicePaid(invoiceId);
    setInvoices((prev) => prev.map((inv) => (inv.id === invoiceId ? updated : inv)));
  }, []);

  const addExpense = useCallback(
    async (params: {
      title: string;
      amount: number;
      categoryId: string;
      date: string;
    }) => {
      const created = await api.createExpense(params);
      setExpenses((prev) =>
        [created, ...prev].sort((a, b) => b.date.localeCompare(a.date)),
      );
      return created;
    },
    [],
  );

  const editExpense = useCallback(
    async (
      expenseId: string,
      patch: Partial<{ title: string; amount: number; categoryId: string; date: string }>,
    ) => {
      const updated = await api.updateExpense(expenseId, patch);
      setExpenses((prev) =>
        prev
          .map((e) => (e.id === expenseId ? updated : e))
          .sort((a, b) => b.date.localeCompare(a.date)),
      );
      return updated;
    },
    [],
  );

  const removeExpense = useCallback(async (expenseId: string) => {
    await api.deleteExpense(expenseId);
    setExpenses((prev) => prev.filter((e) => e.id !== expenseId));
  }, []);

  const addCategory = useCallback(
    async (params: { name: string; color: string }) => {
      const created = await api.createExpenseCategory(params);
      setExpenseCategories((prev) => [...prev, created]);
      return created;
    },
    [],
  );

  const editCategory = useCallback(
    async (categoryId: string, patch: Partial<{ name: string; color: string }>) => {
      const updated = await api.updateExpenseCategory(categoryId, patch);
      setExpenseCategories((prev) =>
        prev.map((c) => (c.id === categoryId ? updated : c)),
      );
      setExpenses((prev) =>
        prev.map((e) =>
          e.categoryId === categoryId
            ? { ...e, category: updated.name, categoryColor: updated.color }
            : e,
        ),
      );
      return updated;
    },
    [],
  );

  const removeCategory = useCallback(
    async (categoryId: string, reassignTo?: string) => {
      await api.deleteExpenseCategory(categoryId, reassignTo);
      setExpenseCategories((prev) => prev.filter((c) => c.id !== categoryId));
      if (reassignTo) {
        await refreshAll(user?.id);
      }
    },
    [refreshAll, user?.id],
  );

  const addCustomer = useCallback(
    async (params: {
      name: string;
      phone: string;
      group: CustomerGroup;
      agreedToOffers: boolean;
    }) => {
      const created = await api.createCustomer(params);
      setCustomers((prev) =>
        [...prev, created].sort((a, b) => a.name.localeCompare(b.name)),
      );
      return created;
    },
    [],
  );

  const toggleCustomerOffers = useCallback(
    async (customerId: string, agreedToOffers: boolean) => {
      const updated = await api.updateCustomer(customerId, { agreedToOffers });
      setCustomers((prev) => prev.map((c) => (c.id === customerId ? updated : c)));
    },
    [],
  );

  const recordOfferSent = useCallback(
    async (params: {
      customerId: string;
      customerName: string;
      group: CustomerGroup | 'All';
      message: string;
    }) => {
      const log = await api.createOfferLog(params);
      setOfferLogs((prev) => [log, ...prev]);
      return log;
    },
    [],
  );

  const dataReadyForUser = Boolean(user && loadedForUserId === user.id);

  return (
    <AppContext.Provider
      value={{
        user,
        shop,
        invoices,
        expenses,
        expenseCategories,
        customers,
        offerLogs,
        initializing,
        dataLoading,
        dataReadyForUser,
        dataError,
        theme,
        language,
        setTheme,
        toggleTheme,
        setLanguage,
        resetAllClientState,
        refreshAll,
        loginUser,
        signupUser,
        logoutUser,
        deleteAccount,
        saveShop,
        addInvoice,
        payInvoice,
        addExpense,
        editExpense,
        removeExpense,
        addCategory,
        editCategory,
        removeCategory,
        addCustomer,
        toggleCustomerOffers,
        recordOfferSent,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used inside AppProvider');
  }
  return ctx;
}
