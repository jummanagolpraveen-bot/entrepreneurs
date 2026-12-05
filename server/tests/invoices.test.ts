import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { toISODate } from '../src/services/invoice.service.js';
import { createUserWithShop, makeTestApp } from './helpers.js';

function offsetDate(days: number): string {
  const dt = new Date();
  dt.setDate(dt.getDate() + days);
  return toISODate(dt);
}

describe('Invoices API', () => {
  it('computes overdue/unpaid/paid dynamically without storing status', async () => {
    const { app } = makeTestApp();
    const { token } = await createUserWithShop(app);

    const overdueRes = await request(app)
      .post('/api/invoices')
      .set('Authorization', `Bearer ${token}`)
      .send({
        customerName: 'Ananya',
        amount: 25000,
        dueDate: offsetDate(-3),
        note: 'Bridal saree',
      });
    expect(overdueRes.status).toBe(201);
    expect(overdueRes.body.invoice.status).toBeUndefined();
    expect(overdueRes.body.invoice.paidAt).toBeNull();

    const futureRes = await request(app)
      .post('/api/invoices')
      .set('Authorization', `Bearer ${token}`)
      .send({
        customerName: 'Priya',
        amount: 8000,
        dueDate: offsetDate(5),
      });
    expect(futureRes.status).toBe(201);

    // Filter overdue
    const overdueList = await request(app)
      .get('/api/invoices?status=overdue')
      .set('Authorization', `Bearer ${token}`);
    expect(overdueList.status).toBe(200);
    expect(overdueList.body.invoices).toHaveLength(1);
    expect(overdueList.body.invoices[0].customerName).toBe('Ananya');

    // Filter unpaid (includes both overdue and future unpaid)
    const unpaidList = await request(app)
      .get('/api/invoices?status=unpaid')
      .set('Authorization', `Bearer ${token}`);
    expect(unpaidList.body.invoices).toHaveLength(2);

    // Mark future invoice as paid
    const paidRes = await request(app)
      .patch(`/api/invoices/${futureRes.body.invoice.id}/pay`)
      .set('Authorization', `Bearer ${token}`);
    expect(paidRes.status).toBe(200);
    expect(paidRes.body.invoice.paidAt).toBeTypeOf('string');
    expect(paidRes.body.invoice.status).toBeUndefined();

    const paidList = await request(app)
      .get('/api/invoices?status=paid')
      .set('Authorization', `Bearer ${token}`);
    expect(paidList.body.invoices).toHaveLength(1);
    expect(paidList.body.invoices[0].customerName).toBe('Priya');
  });

  it('rejects zero, negative, and decimal amounts', async () => {
    const { app } = makeTestApp();
    const { token } = await createUserWithShop(app);

    for (const amount of [0, -500, 125.5]) {
      const res = await request(app)
        .post('/api/invoices')
        .set('Authorization', `Bearer ${token}`)
        .send({
          customerName: 'Test',
          amount,
          dueDate: offsetDate(1),
        });
      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    }
  });

  it('returns 404 when paying another user’s invoice', async () => {
    const { app } = makeTestApp();
    const userA = await createUserWithShop(app, { email: 'inva@shop.in' });
    const userB = await createUserWithShop(app, { email: 'invb@shop.in' });

    const created = await request(app)
      .post('/api/invoices')
      .set('Authorization', `Bearer ${userA.token}`)
      .send({
        customerName: 'Rajesh',
        amount: 5000,
        dueDate: offsetDate(2),
      });

    const res = await request(app)
      .patch(`/api/invoices/${created.body.invoice.id}/pay`)
      .set('Authorization', `Bearer ${userB.token}`);

    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('INVOICE_NOT_FOUND');
  });
});
