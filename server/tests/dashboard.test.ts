import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { toISODate } from '../src/services/invoice.service.js';
import { createUserWithShop, makeTestApp } from './helpers.js';

function offsetDate(days: number): string {
  const dt = new Date();
  dt.setDate(dt.getDate() + days);
  return toISODate(dt);
}

describe('Dashboard Summary API', () => {
  it('returns runwayMonths = null when there are no expenses this month', async () => {
    const { app } = makeTestApp();
    const { token } = await createUserWithShop(app, { openingBalance: 150000 });

    const res = await request(app)
      .get('/api/dashboard/summary')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.cashInHand).toBe(150000);
    expect(res.body.waitingToReceive).toBe(0);
    expect(res.body.spentThisMonth).toBe(0);
    expect(res.body.runwayMonths).toBeNull();
    expect(res.body.overdueInvoices).toEqual([]);
  });

  it('calculates cashInHand, waitingToReceive, spentThisMonth, runwayMonths (1 decimal), and overdueInvoices', async () => {
    const { app } = makeTestApp();
    const { token } = await createUserWithShop(app, { openingBalance: 100000 });

    // Paid invoice: +50,000
    const invPaid = await request(app)
      .post('/api/invoices')
      .set('Authorization', `Bearer ${token}`)
      .send({ customerName: 'Kavita', amount: 50000, dueDate: offsetDate(-5) });
    await request(app)
      .patch(`/api/invoices/${invPaid.body.invoice.id}/pay`)
      .set('Authorization', `Bearer ${token}`);

    // Overdue unpaid invoice: 25,000
    await request(app)
      .post('/api/invoices')
      .set('Authorization', `Bearer ${token}`)
      .send({ customerName: 'Ananya', amount: 25000, dueDate: offsetDate(-2) });

    // Future unpaid invoice: 10,000
    await request(app)
      .post('/api/invoices')
      .set('Authorization', `Bearer ${token}`)
      .send({ customerName: 'Priya', amount: 10000, dueDate: offsetDate(5) });

    // Expense this month: 40,000
    // cashInHand = 100,000 + 50,000 - 40,000 = 110,000
    // runwayMonths = 110,000 / 40,000 = 2.75 -> 2.8 (rounded to 1 decimal)
    await request(app)
      .post('/api/expenses')
      .set('Authorization', `Bearer ${token}`)
      .send({
        label: 'Monthly rent & stock',
        amount: 40000,
        category: 'Rent',
        date: toISODate(),
      });

    const summary = await request(app)
      .get('/api/dashboard/summary')
      .set('Authorization', `Bearer ${token}`);

    expect(summary.status).toBe(200);
    expect(summary.body.cashInHand).toBe(110000);
    expect(summary.body.waitingToReceive).toBe(35000);
    expect(summary.body.spentThisMonth).toBe(40000);
    expect(summary.body.runwayMonths).toBe(2.8);
    expect(summary.body.overdueInvoices).toHaveLength(1);
    expect(summary.body.overdueInvoices[0].customerName).toBe('Ananya');
  });
});
