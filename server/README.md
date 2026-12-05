# Cash Runway — Backend API

REST API for **Cash Runway**, built with Node.js, Express, TypeScript, Zod, bcrypt, and JWT.
All persistence is isolated behind repository interfaces in `src/repositories/` so the in-memory store can be swapped for PostgreSQL without touching routes, controllers, or services.

---

## How to Run

### 1. Configure Environment
```bash
cd server
cp .env.example .env
```
Edit `.env` and set a strong `JWT_SECRET` (at least 16 characters; 32+ recommended) and `CORS_ORIGINS`.

### 2. Install & Start
```bash
npm install
npm run dev       # development with hot reload (http://localhost:4000/api)
```

### 3. Build & Test
```bash
npm run build     # TypeScript check + compile to dist/
npm start         # Run compiled server
npm test          # Run Vitest + Supertest suite
```

---

## Error Format & Codes

Every error response follows:
```json
{
  "error": {
    "code": "ERROR_CODE",
    "message": "Human-readable explanation",
    "fields": { "fieldName": "Optional field-level detail" }
  }
}
```

| HTTP Status | Code | Meaning |
| --- | --- | --- |
| `400` | `VALIDATION_ERROR` | Invalid request body, query, or route params (`fields` lists each issue) |
| `400` | `INVALID_JSON` | Malformed JSON request body |
| `400` | `CONSENT_MISSING` | Customer has `agreedToOffers: false` |
| `401` | `UNAUTHORIZED` | Missing, invalid, or expired Bearer JWT |
| `401` | `INVALID_CREDENTIALS` | Wrong email or password |
| `403` | `CORS_FORBIDDEN` | Request `Origin` is not in `CORS_ORIGINS` |
| `404` | `SHOP_NOT_FOUND` | Shop has not been set up yet (`PUT /api/shop` required) |
| `404` | `CATEGORY_NOT_FOUND` | Expense category does not exist or belongs to another shop |
| `404` | `CUSTOMER_NOT_FOUND` | Customer does not exist or belongs to another shop |
| `404` | `INVOICE_NOT_FOUND` | Invoice does not exist or belongs to another shop |
| `404` | `EXPENSE_NOT_FOUND` | Expense does not exist or belongs to another shop |
| `404` | `NOT_FOUND` | Unknown API route |
| `409` | `EMAIL_TAKEN` | Email is already registered |
| `409` | `CATEGORY_EXISTS` | Expense category name already exists in this shop (case-insensitive) |
| `409` | `CATEGORY_IN_USE` | Category has expenses; pass `?reassignTo=<categoryId>` when deleting |
| `429` | `RATE_LIMITED` | Auth rate limit exceeded (10 requests / 15 min per IP) |
| `429` | `OFFER_TOO_SOON` | Customer was messaged within 7 days (`fields.nextAllowedAt` included) |

---

## Endpoints & `curl` Examples

Base URL: `http://localhost:4000/api`

### Health
```bash
curl http://localhost:4000/api/health
```

### Auth
```bash
# Sign up
curl -X POST http://localhost:4000/api/auth/signup \
  -H "Content-Type: application/json" \
  -d '{"name":"Asha Kulkarni","email":"asha@vastra.in","password":"password123"}'

# Log in
curl -X POST http://localhost:4000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"asha@vastra.in","password":"password123"}'

# Current user
curl http://localhost:4000/api/auth/me \
  -H "Authorization: Bearer <TOKEN>"

# Update user language (en | hi | kn)
curl -X PATCH http://localhost:4000/api/auth/me \
  -H "Authorization: Bearer <TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{"language":"hi"}'
```

### Shop
```bash
# Get shop
curl http://localhost:4000/api/shop \
  -H "Authorization: Bearer <TOKEN>"

# Create or update shop (customType required when type is "other")
curl -X PUT http://localhost:4000/api/shop \
  -H "Authorization: Bearer <TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{"name":"Lakshmi Vastra Kendra","type":"other","customType":"Bridal Boutique","openingBalance":250000}'
```

### Expense Categories
```bash
# List categories
curl http://localhost:4000/api/expense-categories \
  -H "Authorization: Bearer <TOKEN>"

# Create category
curl -X POST http://localhost:4000/api/expense-categories \
  -H "Authorization: Bearer <TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{"name":"Packaging","color":"#6D28D9"}'

# Rename or recolor category
curl -X PATCH http://localhost:4000/api/expense-categories/<CATEGORY_ID> \
  -H "Authorization: Bearer <TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{"name":"Bags & Boxes","color":"#C2410C"}'

# Delete category (include ?reassignTo=<OTHER_ID> if category has expenses)
curl -X DELETE "http://localhost:4000/api/expense-categories/<CATEGORY_ID>?reassignTo=<OTHER_ID>" \
  -H "Authorization: Bearer <TOKEN>"
```

### Customers
```bash
# List customers
curl http://localhost:4000/api/customers \
  -H "Authorization: Bearer <TOKEN>"

# Create customer
curl -X POST http://localhost:4000/api/customers \
  -H "Authorization: Bearer <TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{"name":"Priya Nair","phone":"9820112233","group":"Women'\''s wear","agreedToOffers":true}'

# Update customer
curl -X PATCH http://localhost:4000/api/customers/<CUSTOMER_ID> \
  -H "Authorization: Bearer <TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{"agreedToOffers":false}'
```

### Invoices
```bash
# List invoices (all | unpaid | overdue | paid)
curl "http://localhost:4000/api/invoices?status=overdue" \
  -H "Authorization: Bearer <TOKEN>"

# Create invoice
curl -X POST http://localhost:4000/api/invoices \
  -H "Authorization: Bearer <TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{"customerName":"Ananya Deshmukh","amount":42500,"dueDate":"2026-12-01","note":"Bridal saree"}'

# Mark invoice paid
curl -X PATCH http://localhost:4000/api/invoices/<INVOICE_ID>/pay \
  -H "Authorization: Bearer <TOKEN>"
```

### Expenses & Reports
```bash
# List expenses (optional ?month=YYYY-MM)
curl "http://localhost:4000/api/expenses?month=2026-12" \
  -H "Authorization: Bearer <TOKEN>"

# Create expense (pass categoryId or category name)
curl -X POST http://localhost:4000/api/expenses \
  -H "Authorization: Bearer <TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{"label":"Surat silk restock","amount":48000,"categoryId":"<CATEGORY_ID>","date":"2026-12-03"}'

# Edit expense
curl -X PATCH http://localhost:4000/api/expenses/<EXPENSE_ID> \
  -H "Authorization: Bearer <TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{"amount":49500}'

# Delete expense
curl -X DELETE http://localhost:4000/api/expenses/<EXPENSE_ID> \
  -H "Authorization: Bearer <TOKEN>"

# Monthly expense summary
curl "http://localhost:4000/api/expenses/summary?month=2026-12" \
  -H "Authorization: Bearer <TOKEN>"

# Yearly money-in vs money-out report
curl "http://localhost:4000/api/reports/yearly?year=2026" \
  -H "Authorization: Bearer <TOKEN>"
```

### Weekly Offers
```bash
# List offer logs
curl http://localhost:4000/api/offer-logs \
  -H "Authorization: Bearer <TOKEN>"

# Log an offer send (enforces agreedToOffers + 7-day cooldown)
curl -X POST http://localhost:4000/api/offer-logs \
  -H "Authorization: Bearer <TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{"customerId":"<CUSTOMER_ID>","message":"Flat 15% off! Reply STOP to stop offers."}'
```

### Dashboard Summary
```bash
curl http://localhost:4000/api/dashboard/summary \
  -H "Authorization: Bearer <TOKEN>"
```

---

## Front-End Function → Endpoint Mapping

| Front-End Function (`/src/services/api.ts`) | Method & Endpoint |
| --- | --- |
| `login` | `POST /api/auth/login` (+ `GET /api/shop`) |
| `signup` | `POST /api/auth/signup` |
| `getShop` | `GET /api/shop` |
| `updateShop` | `PUT /api/shop` |
| `listInvoices` | `GET /api/invoices?status=...` |
| `createInvoice` | `POST /api/invoices` |
| `markInvoicePaid` | `PATCH /api/invoices/:id/pay` |
| `listExpenses` | `GET /api/expenses` |
| `createExpense` | `POST /api/expenses` |
| `deleteExpense` | `DELETE /api/expenses/:id` |
| `listCustomers` | `GET /api/customers` |
| `createCustomer` | `POST /api/customers` |
| `updateCustomer` | `PATCH /api/customers/:id` |
| `listOfferLogs` | `GET /api/offer-logs` |
| `createOfferLog` | `POST /api/offer-logs` |

---

## How to Add a New Language

1. **Front end locales**: Copy `src/locales/en.json` to `src/locales/<code>.json` (e.g. `ta.json`) and translate all values, keeping the exact same JSON keys.
2. **Locale parity check**: Add the new filename to `files` in `scripts/check-locales.mjs` and run `npm run check:locales` to verify zero missing/extra keys.
3. **Register in i18n**: Import the new JSON in `src/i18n.ts`, add it to `resources`, and map its `Intl` locale in `getIntlLocale()` (e.g. `ta-IN`).
4. **Language selector & types**: Add the language code to `LanguageCode` in `src/types.ts`, `server/src/types.ts`, and `updateMeSchema` in `server/src/schemas/auth.schema.ts`, then add the option to the language dropdowns in `AuthPage.tsx` and `SettingsPage.tsx`.
5. **Fonts**: If the script needs a dedicated webfont, include it in `index.html` and add it to the `font-family` stack in `src/index.css`.
