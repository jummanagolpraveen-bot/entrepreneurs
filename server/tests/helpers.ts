import request from 'supertest';
import { createApp } from '../src/app.js';
import { createInMemoryRepositories } from '../src/repositories/memory.js';

export function makeTestApp(enableRateLimit = false) {
  const repos = createInMemoryRepositories();
  const app = createApp({
    repos,
    jwtSecret: 'test-jwt-secret-at-least-32-characters-long',
    corsOrigins: ['http://localhost:5173'],
    bcryptCost: 4,
    enableRateLimit,
  });
  return { app, repos };
}

export async function createUserWithShop(
  app: ReturnType<typeof createApp>,
  overrides: {
    name?: string;
    email?: string;
    password?: string;
    shopName?: string;
    openingBalance?: number;
  } = {},
) {
  const email = overrides.email ?? `owner_${Math.random().toString(36).slice(2)}@shop.in`;
  const signupRes = await request(app)
    .post('/api/auth/signup')
    .send({
      name: overrides.name ?? 'Asha Kulkarni',
      email,
      password: overrides.password ?? 'secret123',
    });

  const token: string = signupRes.body.token;

  const shopRes = await request(app)
    .put('/api/shop')
    .set('Authorization', `Bearer ${token}`)
    .send({
      name: overrides.shopName ?? 'Lakshmi Vastra Kendra',
      type: 'clothes',
      openingBalance: overrides.openingBalance ?? 100000,
    });

  return {
    token,
    user: signupRes.body.user,
    shop: shopRes.body.shop,
  };
}
