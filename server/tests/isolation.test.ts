import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { toISODate } from '../src/services/invoice.service.js';
import { createUserWithShop, makeTestApp } from './helpers.js';

describe('Cross-user isolation & Cache-Control: no-store', () => {
  it('isolates all lists, by-id routes (404), and dashboard summary between user A and brand-new user B', async () => {
    const { app } = makeTestApp();

    // User A sets up shop and creates data in every entity
    const userA = await createUserWithShop(app, {
      email: 'usera@shop.in',
      shopName: 'Alpha Textiles',
      openingBalance: 200000,
    });

    const custA = await request(app)
      .post('/api/customers')
      .set('Authorization', `Bearer ${userA.token}`)
      .send({
        name: 'Asha Buyer',
        phone: '9876543210',
        group: "Women's wear",
        agreedToOffers: true,
      });
    expect(custA.status).toBe(201);

    const invA = await request(app)
      .post('/api/invoices')
      .set('Authorization', `Bearer ${userA.token}`)
      .send({
        customerName: 'Asha Buyer',
        amount: 15000,
        dueDate: '2020-01-01',
      });
    expect(invA.status).toBe(201);

    const expA = await request(app)
      .post('/api/expenses')
      .set('Authorization', `Bearer ${userA.token}`)
      .send({
        label: 'Rent A',
        amount: 12000,
        category: 'Rent',
        date: toISODate(),
      });
    expect(expA.status).toBe(201);

    const offA = await request(app)
      .post('/api/offer-logs')
      .set('Authorization', `Bearer ${userA.token}`)
      .send({
        customerId: custA.body.customer.id,
        message: 'Sale! Reply STOP to stop offers.',
      });
    expect(offA.status).toBe(201);

    // Brand-new User B signs up and creates an empty shop (openingBalance: 0)
    const userB = await createUserWithShop(app, {
      email: 'userb@shop.in',
      shopName: 'Beta Kirana',
      openingBalance: 0,
    });

    // Verify Cache-Control: no-store + empty lists for User B
    const [custListB, invListB, expListB, offListB, dashB] = await Promise.all([
      request(app).get('/api/customers').set('Authorization', `Bearer ${userB.token}`),
      request(app).get('/api/invoices').set('Authorization', `Bearer ${userB.token}`),
      request(app).get('/api/expenses').set('Authorization', `Bearer ${userB.token}`),
      request(app).get('/api/offer-logs').set('Authorization', `Bearer ${userB.token}`),
      request(app).get('/api/dashboard/summary').set('Authorization', `Bearer ${userB.token}`),
    ]);

    for (const res of [custListB, invListB, expListB, offListB, dashB]) {
      expect(res.status).toBe(200);
      expect(res.headers['cache-control']).toBe('no-store');
    }

    expect(custListB.body.customers).toEqual([]);
    expect(invListB.body.invoices).toEqual([]);
    expect(expListB.body.expenses).toEqual([]);
    expect(offListB.body.offerLogs).toEqual([]);
    expect(dashB.body).toEqual({
      cashInHand: 0,
      waitingToReceive: 0,
      spentThisMonth: 0,
      runwayMonths: null,
      overdueInvoices: [],
    });

    // Verify every by-id route returns 404 for User A's records
    const patchCust = await request(app)
      .patch(`/api/customers/${custA.body.customer.id}`)
      .set('Authorization', `Bearer ${userB.token}`)
      .send({ name: 'Hacked' });
    expect(patchCust.status).toBe(404);

    const payInv = await request(app)
      .patch(`/api/invoices/${invA.body.invoice.id}/pay`)
      .set('Authorization', `Bearer ${userB.token}`);
    expect(payInv.status).toBe(404);

    const delExp = await request(app)
      .delete(`/api/expenses/${expA.body.expense.id}`)
      .set('Authorization', `Bearer ${userB.token}`);
    expect(delExp.status).toBe(404);

    const sendOff = await request(app)
      .post('/api/offer-logs')
      .set('Authorization', `Bearer ${userB.token}`)
      .send({
        customerId: custA.body.customer.id,
        message: 'Hacked offer',
      });
    expect(sendOff.status).toBe(404);
  });
});
