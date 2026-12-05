import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { makeTestApp } from './helpers.js';

describe('Auth & Health API', () => {
  it('returns 200 on GET /api/health', async () => {
    const { app } = makeTestApp();
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
  });

  it('signs up, logs in, and returns /auth/me without passwordHash', async () => {
    const { app } = makeTestApp();

    const signup = await request(app).post('/api/auth/signup').send({
      name: 'Asha',
      email: 'asha@vastra.in',
      password: 'password123',
    });

    expect(signup.status).toBe(201);
    expect(signup.body.token).toBeTypeOf('string');
    expect(signup.body.user.email).toBe('asha@vastra.in');
    expect(signup.body.user.passwordHash).toBeUndefined();

    const login = await request(app).post('/api/auth/login').send({
      email: 'asha@vastra.in',
      password: 'password123',
    });

    expect(login.status).toBe(200);
    expect(login.body.token).toBeTypeOf('string');
    expect(login.body.user.passwordHash).toBeUndefined();

    const me = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${login.body.token}`);

    expect(me.status).toBe(200);
    expect(me.body.user.email).toBe('asha@vastra.in');
    expect(me.body.user.passwordHash).toBeUndefined();
  });

  it('rejects duplicate email on signup with 409', async () => {
    const { app } = makeTestApp();
    await request(app).post('/api/auth/signup').send({
      name: 'Asha',
      email: 'dup@vastra.in',
      password: 'password123',
    });

    const dup = await request(app).post('/api/auth/signup').send({
      name: 'Asha 2',
      email: 'DUP@vastra.in',
      password: 'password123',
    });

    expect(dup.status).toBe(409);
    expect(dup.body.error.code).toBe('EMAIL_TAKEN');
  });

  it('rejects wrong password with 401 and missing token with 401', async () => {
    const { app } = makeTestApp();
    await request(app).post('/api/auth/signup').send({
      name: 'Asha',
      email: 'asha2@vastra.in',
      password: 'password123',
    });

    const badLogin = await request(app).post('/api/auth/login').send({
      email: 'asha2@vastra.in',
      password: 'wrong-password',
    });
    expect(badLogin.status).toBe(401);
    expect(badLogin.body.error.code).toBe('INVALID_CREDENTIALS');

    const unauth = await request(app).get('/api/auth/me');
    expect(unauth.status).toBe(401);
    expect(unauth.body.error.code).toBe('UNAUTHORIZED');
  });

  it('rate limits auth routes after 10 requests per IP', async () => {
    const { app } = makeTestApp(true);

    for (let i = 0; i < 10; i++) {
      const res = await request(app).post('/api/auth/login').send({
        email: 'nobody@vastra.in',
        password: 'password123',
      });
      expect(res.status).toBe(401);
    }

    const blocked = await request(app).post('/api/auth/login').send({
      email: 'nobody@vastra.in',
      password: 'password123',
    });
    expect(blocked.status).toBe(429);
    expect(blocked.body.error.code).toBe('RATE_LIMITED');
  });
});
