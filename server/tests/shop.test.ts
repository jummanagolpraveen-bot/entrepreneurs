import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { makeTestApp } from './helpers.js';

describe('Shop API', () => {
  it('returns null before setup, then creates and updates shop', async () => {
    const { app } = makeTestApp();
    const signup = await request(app).post('/api/auth/signup').send({
      name: 'Asha',
      email: 'shop@vastra.in',
      password: 'password123',
    });
    const token = signup.body.token;

    const initial = await request(app)
      .get('/api/shop')
      .set('Authorization', `Bearer ${token}`);
    expect(initial.status).toBe(200);
    expect(initial.body.shop).toBeNull();

    const created = await request(app)
      .put('/api/shop')
      .set('Authorization', `Bearer ${token}`)
      .send({
        name: 'Lakshmi Vastra Kendra',
        type: 'clothes',
        openingBalance: 250000,
      });
    expect(created.status).toBe(200);
    expect(created.body.shop.name).toBe('Lakshmi Vastra Kendra');
    expect(created.body.shop.customType).toBeNull();
    expect(created.body.shop.openingBalance).toBe(250000);

    // Selecting "other" requires customType (2-40 chars)
    const missingCustom = await request(app)
      .put('/api/shop')
      .set('Authorization', `Bearer ${token}`)
      .send({
        name: 'My Boutique',
        type: 'other',
        openingBalance: 10000,
      });
    expect(missingCustom.status).toBe(400);
    expect(missingCustom.body.error.code).toBe('VALIDATION_ERROR');

    const withCustom = await request(app)
      .put('/api/shop')
      .set('Authorization', `Bearer ${token}`)
      .send({
        name: 'My Boutique',
        type: 'other',
        customType: 'Tailoring & Alterations',
        openingBalance: 10000,
      });
    expect(withCustom.status).toBe(200);
    expect(withCustom.body.shop.type).toBe('other');
    expect(withCustom.body.shop.customType).toBe('Tailoring & Alterations');

    // Too short shop name rejected
    const shortName = await request(app)
      .put('/api/shop')
      .set('Authorization', `Bearer ${token}`)
      .send({
        name: 'A',
        type: 'clothes',
        openingBalance: 10000,
      });
    expect(shortName.status).toBe(400);

    const badDecimal = await request(app)
      .put('/api/shop')
      .set('Authorization', `Bearer ${token}`)
      .send({
        name: 'Lakshmi Vastra Kendra',
        type: 'clothes',
        openingBalance: 100.5,
      });
    expect(badDecimal.status).toBe(400);
    expect(badDecimal.body.error.code).toBe('VALIDATION_ERROR');
  });
});
