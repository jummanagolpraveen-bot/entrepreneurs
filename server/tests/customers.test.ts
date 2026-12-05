import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createUserWithShop, makeTestApp } from './helpers.js';

describe('Customers API', () => {
  it('creates, lists, and updates customers', async () => {
    const { app } = makeTestApp();
    const { token } = await createUserWithShop(app);

    const created = await request(app)
      .post('/api/customers')
      .set('Authorization', `Bearer ${token}`)
      .send({
        name: 'Priya Nair',
        phone: '9820112233',
        group: "Women's wear",
        agreedToOffers: true,
      });

    expect(created.status).toBe(201);
    const id = created.body.customer.id;

    const list = await request(app)
      .get('/api/customers')
      .set('Authorization', `Bearer ${token}`);
    expect(list.status).toBe(200);
    expect(list.body.customers).toHaveLength(1);

    const updated = await request(app)
      .patch(`/api/customers/${id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ agreedToOffers: false });
    expect(updated.status).toBe(200);
    expect(updated.body.customer.agreedToOffers).toBe(false);
  });

  it('returns 404 when accessing another user’s customer', async () => {
    const { app } = makeTestApp();
    const userA = await createUserWithShop(app, { email: 'a@shop.in' });
    const userB = await createUserWithShop(app, { email: 'b@shop.in' });

    const created = await request(app)
      .post('/api/customers')
      .set('Authorization', `Bearer ${userA.token}`)
      .send({
        name: 'Rajesh Sharma',
        phone: '9876543210',
        group: "Men's wear",
        agreedToOffers: true,
      });

    const res = await request(app)
      .patch(`/api/customers/${created.body.customer.id}`)
      .set('Authorization', `Bearer ${userB.token}`)
      .send({ agreedToOffers: false });

    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('CUSTOMER_NOT_FOUND');
  });
});
