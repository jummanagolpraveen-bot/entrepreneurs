# Cash Runway

A mobile-first, installable PWA front end that helps small shop owners in India manage **invoices, cash runway, expenses, and weekly WhatsApp customer offers**.

> **Note:** This is the complete front end with a mock `localStorage` data layer in `src/services/api.ts`. All UI components and state go through `src/services/api.ts`, making it straightforward to swap in a real REST/GraphQL backend later.

---

## How to Run

### Prerequisites
- Node.js 18+ and npm

### Local Development
```bash
npm install
npm run dev
```
Open the URL printed in your terminal (usually `http://localhost:5173`).

### Production Build & PWA Preview
```bash
npm run build
npm run preview
```
> Service workers and PWA install prompts work on `http://localhost` or over HTTPS.

### Docker Deployment (Front End + Back End)
1. Copy the root `.env.example` to `.env` and set a strong `JWT_SECRET` (at least 32 characters):
   ```bash
   cp .env.example .env
   ```
2. Build and start both containers:
   ```bash
   docker compose up -d --build
   ```
3. Open `http://localhost:8080` (Nginx serves the PWA and proxies `/api/*` to the Express back end).
   - Files: [Dockerfile](file:///c:/Users/Hp/entrepreneurs/Dockerfile), [nginx.conf](file:///c:/Users/Hp/entrepreneurs/nginx.conf), [server/Dockerfile](file:///c:/Users/Hp/entrepreneurs/server/Dockerfile), [docker-compose.yml](file:///c:/Users/Hp/entrepreneurs/docker-compose.yml).

---

## Folder Map

```text
entrepreneurs/
├── public/
│   ├── manifest.json            # PWA web app manifest (standalone, #0E6B57 theme)
│   ├── sw.js                    # Service worker for offline app-shell caching
│   └── icons/                   # 192x192 & 512x512 PNG app icons
├── index.html                   # Manrope Google Font, viewport, manifest & meta tags
├── src/
│   ├── types.ts                 # User, Shop, Customer, Invoice, Expense, OfferLog
│   ├── utils/
│   │   ├── format.ts            # Intl.NumberFormat('en-IN') ₹ formatting & dates
│   │   ├── business.ts          # Cash, runway, overdue, 7-day offer eligibility rules
│   │   └── whatsapp.ts          # wa.me link builders & "Reply STOP to stop offers."
│   ├── services/
│   │   ├── api.ts               # Async mock API layer + clothes shop seed data
│   │   └── storage.ts           # Internal localStorage helper (only used by api.ts)
│   ├── store/
│   │   └── AppContext.tsx       # App state, theme (light/dark), language, actions
│   ├── components/
│   │   ├── layout/
│   │   │   ├── AppShell.tsx     # Responsive shell (390px mobile + 1280px desktop)
│   │   │   ├── BottomNav.tsx    # Mobile bottom navigation (44px+ tap targets)
│   │   │   └── Sidebar.tsx      # Desktop sidebar navigation
│   │   └── ui/
│   │       ├── Modal.tsx        # Accessible mobile bottom-sheet / modal
│   │       ├── RunwayBar.tsx    # 6-segment cash runway progress bar
│   │       ├── StateViews.tsx   # Loading skeletons, EmptyState, ErrorBanner
│   │       └── StatusBadge.tsx  # Paid (green), Overdue (red), Due (amber)
│   ├── pages/
│   │   ├── AuthPage.tsx         # Login / Sign up + Demo Shop quick login
│   │   ├── OnboardingPage.tsx   # Shop name, type, opening cash balance
│   │   ├── DashboardPage.tsx    # Runway hero, 3 cash cards, overdue collection list
│   │   ├── InvoicesPage.tsx     # Filters, create bill, mark paid, WhatsApp reminder
│   │   ├── ExpensesPage.tsx     # Quick add, monthly total, expense list, delete
│   │   ├── CustomersPage.tsx    # Customer list, groups, add & offer opt-in toggle
│   │   ├── OffersPage.tsx       # Offer composer, live preview, 7-day cooldown, wa.me
│   │   └── SettingsPage.tsx     # Shop profile, light/dark toggle, language, logout
│   ├── App.tsx                  # React Router routes & auth/onboarding guards
│   ├── main.tsx                 # Entry point + service worker registration
│   └── index.css                # Tailwind CSS v4 + Manrope font + tap-target rules
└── README.md
```

---

## Business Rules Implemented

- **Cash in hand**: `openingBalance + sum(paid invoices) - sum(expenses)`
- **Runway (months)**: `cashInHand / spentThisMonth` (displays `—` when there are no expenses this month)
- **Overdue invoice**: `status === 'unpaid'` and `dueDate < today`
- **Weekly offers**: Only targets customers in the selected group where `agreedToOffers === true` AND who have not been messaged in the last 7 days. Displays the exact count of skipped customers and reasons. Every message ends with `Reply STOP to stop offers.`

---

## Backend API Contract (`src/services/api.ts`)

When replacing the mock layer with a real backend, implement these async functions (keeping the same signatures and `src/types.ts` models):

| Function | Purpose |
| --- | --- |
| `login({ phone, password })` | Authenticate user and return `{ user, shop }` |
| `signup({ name, phone, password })` | Register new user and return `{ user, shop: null }` |
| `logoutSession()` | Clear session / auth token |
| `getSessionUser()` | Fetch currently authenticated user or `null` |
| `getShop()` | Fetch current user's `Shop` or `null` |
| `updateShop({ name, type, openingBalance })` | Create or update `Shop` profile |
| `listInvoices()` | List all `Invoice` records for the shop |
| `createInvoice({ customerId, amount, dueDate, note })` | Create a new unpaid `Invoice` |
| `markInvoicePaid(invoiceId)` | Mark an invoice as `paid` with `paidAt` timestamp |
| `listExpenses()` | List all `Expense` records for the shop |
| `createExpense({ title, amount, category, date })` | Create a new `Expense` |
| `deleteExpense(expenseId)` | Delete an `Expense` by ID |
| `listCustomers()` | List all `Customer` records for the shop |
| `createCustomer({ name, phone, group, agreedToOffers })` | Create a new `Customer` |
| `updateCustomer(customerId, patch)` | Update customer details or `agreedToOffers` |
| `listOfferLogs()` | List `OfferLog` entries for 7-day cooldown checks |
| `createOfferLog({ customerId, customerName, group, message })` | Record a sent WhatsApp offer |
