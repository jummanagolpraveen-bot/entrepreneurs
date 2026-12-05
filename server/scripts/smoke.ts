/**
 * End-to-end API smoke test against a live or local Cash Runway API.
 * Usage:
 *   BASE_URL=https://your-app.vercel.app npx tsx scripts/smoke.ts
 */
const BASE_URL = (process.env.BASE_URL ?? 'http://localhost:4000').replace(/\/$/, '');
const API = `${BASE_URL}/api`;

function assert(cond: unknown, msg: string): asserts cond {
  if (!cond) {
    throw new Error(`SMOKE_ASSERTION_FAILED: ${msg}`);
  }
}

async function req<T>(
  path: string,
  init: RequestInit = {},
  token?: string,
): Promise<{ status: number; data: T }> {
  const headers = new Headers(init.headers);
  if (init.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  const res = await fetch(`${API}${path}`, { ...init, headers });
  const data = (res.status === 204 ? undefined : await res.json().catch(() => ({}))) as T;
  return { status: res.status, data };
}

async function main() {
  console.log(`Running Cash Runway smoke test against ${API}...`);

  // 1. Health
  const health = await req<{ status: string; db: string }>('/health');
  assert(health.status === 200 && health.data.status === 'ok', 'Health check failed');

  const password = 'SmokeTestPassword123!';
  const emailA = `smoke_a_${Date.now()}@cashrunway.in`;
  const emailB = `smoke_b_${Date.now()}@cashrunway.in`;

  // 2. Signup User A
  const signupA = await req<{ token: string }>('/auth/signup', {
    method: 'POST',
    body: JSON.stringify({ name: 'Smoke A', email: emailA, password }),
  });
  assert(signupA.status === 201 && signupA.data.token, 'Signup A failed');
  const tokenA = signupA.data.token;

  try {
    // 3. Create Shop A
    const shopA = await req<{ shop: { id: string } }>(
      '/shop',
      {
        method: 'PUT',
        body: JSON.stringify({
          name: 'Smoke Vastra Kendra',
          type: 'clothes',
          openingBalance: 100000,
        }),
      },
      tokenA,
    );
    assert(shopA.status === 200, 'PUT /shop failed');

    // 4. Create Customer
    const cust = await req<{ customer: { id: string } }>(
      '/customers',
      {
        method: 'POST',
        body: JSON.stringify({
          name: 'Priya Smoke',
          phone: '9876543210',
          group: "Women's wear",
          agreedToOffers: true,
        }),
      },
      tokenA,
    );
    assert(cust.status === 201, 'Create customer failed');

    // 5. Create & Pay Invoice
    const inv = await req<{ invoice: { id: string } }>(
      '/invoices',
      {
        method: 'POST',
        body: JSON.stringify({
          customerName: 'Priya Smoke',
          amount: 20000,
          dueDate: '2026-12-01',
        }),
      },
      tokenA,
    );
    assert(inv.status === 201, 'Create invoice failed');

    const pay = await req(
      `/invoices/${inv.data.invoice.id}/pay`,
      { method: 'PATCH' },
      tokenA,
    );
    assert(pay.status === 200, 'Mark invoice paid failed');

    // 6. Create Expense
    const exp = await req(
      '/expenses',
      {
        method: 'POST',
        body: JSON.stringify({
          label: 'Smoke Rent',
          amount: 30000,
          category: 'Rent',
          date: new Date().toISOString().slice(0, 10),
        }),
      },
      tokenA,
    );
    assert(exp.status === 201, 'Create expense failed');

    // 7. Dashboard summary
    const dash = await req<{
      cashInHand: number;
      spentThisMonth: number;
      runwayMonths: number;
    }>('/dashboard/summary', {}, tokenA);
    assert(dash.status === 200, 'Dashboard summary failed');
    assert(dash.data.cashInHand === 90000, `Expected cashInHand=90000, got ${dash.data.cashInHand}`);
    assert(dash.data.spentThisMonth === 30000, 'Expected spentThisMonth=30000');
    assert(dash.data.runwayMonths === 3, `Expected runwayMonths=3, got ${dash.data.runwayMonths}`);

    // 8. Offer log twice (2nd must fail with OFFER_TOO_SOON)
    const offer1 = await req(
      '/offer-logs',
      {
        method: 'POST',
        body: JSON.stringify({
          customerId: cust.data.customer.id,
          message: 'Smoke offer! Reply STOP to stop offers.',
        }),
      },
      tokenA,
    );
    assert(offer1.status === 201, 'First offer log failed');

    const offer2 = await req<{ error: { code: string } }>(
      '/offer-logs',
      {
        method: 'POST',
        body: JSON.stringify({
          customerId: cust.data.customer.id,
          message: 'Second offer! Reply STOP to stop offers.',
        }),
      },
      tokenA,
    );
    assert(
      offer2.status === 429 && offer2.data.error?.code === 'OFFER_TOO_SOON',
      'Second offer log should fail with OFFER_TOO_SOON',
    );

    // 9. Signup User B & verify isolation
    const signupB = await req<{ token: string }>('/auth/signup', {
      method: 'POST',
      body: JSON.stringify({ name: 'Smoke B', email: emailB, password }),
    });
    assert(signupB.status === 201, 'Signup B failed');
    const tokenB = signupB.data.token;

    try {
      await req(
        '/shop',
        {
          method: 'PUT',
          body: JSON.stringify({ name: 'Shop B', type: 'grocery', openingBalance: 0 }),
        },
        tokenB,
      );
      const custB = await req<{ customers: unknown[] }>('/customers', {}, tokenB);
      assert(custB.data.customers.length === 0, 'User B saw User A customers!');
    } finally {
      await req('/auth/me', { method: 'DELETE', body: JSON.stringify({ password }) }, tokenB);
    }
  } finally {
    await req('/auth/me', { method: 'DELETE', body: JSON.stringify({ password }) }, tokenA);
  }

  console.log('ALL SMOKE CHECKS PASSED!');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
