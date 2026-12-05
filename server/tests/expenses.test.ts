import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createUserWithShop, makeTestApp } from './helpers.js';

describe('Expenses API', () => {
  it('creates, filters by month, and deletes expenses', async () => {
    const { app } = makeTestApp();
    const { token } = await createUserWithShop(app);

    const e1 = await request(app)
      .post('/api/expenses')
      .set('Authorization', `Bearer ${token}`)
      .send({
        label: 'Silk stock',
        amount: 45000,
        category: 'Inventory',
        date: '2026-12-02',
      });
    expect(e1.status).toBe(201);

    const e2 = await request(app)
      .post('/api/expenses')
      .set('Authorization', `Bearer ${token}`)
      .send({
        label: 'November rent',
        amount: 20000,
        category: 'Rent',
        date: '2026-11-28',
      });
    expect(e2.status).toBe(201);

    const decList = await request(app)
      .get('/api/expenses?month=2026-12')
      .set('Authorization', `Bearer ${token}`);
    expect(decList.status).toBe(200);
    expect(decList.body.expenses).toHaveLength(1);
    expect(decList.body.expenses[0].label).toBe('Silk stock');

    const del = await request(app)
      .delete(`/api/expenses/${e1.body.expense.id}`)
      .set('Authorization', `Bearer ${token}`);
    expect(del.status).toBe(204);

    const allAfter = await request(app)
      .get('/api/expenses')
      .set('Authorization', `Bearer ${token}`);
    expect(allAfter.body.expenses).toHaveLength(1);
  });

  it('returns 404 when deleting another user’s expense', async () => {
    const { app } = makeTestApp();
    const userA = await createUserWithShop(app, { email: 'expa@shop.in' });
    const userB = await createUserWithShop(app, { email: 'expb@shop.in' });

    const created = await request(app)
      .post('/api/expenses')
      .set('Authorization', `Bearer ${userA.token}`)
      .send({
        label: 'Electricity',
        amount: 3000,
        category: 'Utilities',
        date: '2026-12-01',
      });

    const res = await request(app)
      .delete(`/api/expenses/${created.body.expense.id}`)
      .set('Authorization', `Bearer ${userB.token}`);

    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('EXPENSE_NOT_FOUND');
  });
});
