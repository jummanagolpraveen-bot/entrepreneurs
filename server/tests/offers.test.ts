import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createUserWithShop, makeTestApp } from './helpers.js';

describe('Offers API (consent & 7-day cooldown)', () => {
  it('rejects with CONSENT_MISSING when customer has not agreed to offers', async () => {
    const { app } = makeTestApp();
    const { token } = await createUserWithShop(app);

    const custRes = await request(app)
      .post('/api/customers')
      .set('Authorization', `Bearer ${token}`)
      .send({
        name: 'Vikram Patel',
        phone: '9765432109',
        group: "Men's wear",
        agreedToOffers: false,
      });

    const offerRes = await request(app)
      .post('/api/offer-logs')
      .set('Authorization', `Bearer ${token}`)
      .send({
        customerId: custRes.body.customer.id,
        message: 'Flat 20% off! Reply STOP to stop offers.',
      });

    expect(offerRes.status).toBe(400);
    expect(offerRes.body.error.code).toBe('CONSENT_MISSING');
  });

  it('allows first offer and rejects second offer within 7 days with OFFER_TOO_SOON + nextAllowedAt', async () => {
    const { app } = makeTestApp();
    const { token } = await createUserWithShop(app);

    const custRes = await request(app)
      .post('/api/customers')
      .set('Authorization', `Bearer ${token}`)
      .send({
        name: 'Priya Nair',
        phone: '9820112233',
        group: "Women's wear",
        agreedToOffers: true,
      });

    const first = await request(app)
      .post('/api/offer-logs')
      .set('Authorization', `Bearer ${token}`)
      .send({
        customerId: custRes.body.customer.id,
        message: 'Festive sale! Reply STOP to stop offers.',
      });
    expect(first.status).toBe(201);

    const second = await request(app)
      .post('/api/offer-logs')
      .set('Authorization', `Bearer ${token}`)
      .send({
        customerId: custRes.body.customer.id,
        message: 'Another sale! Reply STOP to stop offers.',
      });
    expect(second.status).toBe(429);
    expect(second.body.error.code).toBe('OFFER_TOO_SOON');
    expect(second.body.error.fields.nextAllowedAt).toBeTypeOf('string');
  });

  it('returns 404 when sending an offer to another user’s customer', async () => {
    const { app } = makeTestApp();
    const userA = await createUserWithShop(app, { email: 'offa@shop.in' });
    const userB = await createUserWithShop(app, { email: 'offb@shop.in' });

    const custRes = await request(app)
      .post('/api/customers')
      .set('Authorization', `Bearer ${userA.token}`)
      .send({
        name: 'Ananya',
        phone: '9911223344',
        group: 'Bridal',
        agreedToOffers: true,
      });

    const res = await request(app)
      .post('/api/offer-logs')
      .set('Authorization', `Bearer ${userB.token}`)
      .send({
        customerId: custRes.body.customer.id,
        message: 'Offer! Reply STOP to stop offers.',
      });

    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('CUSTOMER_NOT_FOUND');
  });
});
