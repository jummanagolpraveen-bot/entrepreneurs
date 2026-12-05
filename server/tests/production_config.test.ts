import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { validateProductionConfig } from '../src/config.js';
import { makeTestApp } from './helpers.js';

const VALID_PROD_ENV: NodeJS.ProcessEnv = {
  NODE_ENV: 'production',
  REPO_DRIVER: 'prisma',
  DATABASE_URL: 'postgresql://u:p@ep-pooler.neon.tech/db?sslmode=require',
  DIRECT_URL: 'postgresql://u:p@ep-direct.neon.tech/db?sslmode=require',
  JWT_SECRET: 'a_very_strong_random_production_secret_key_999',
  CORS_ORIGINS: 'https://cash-runway.vercel.app',
};

describe('Production safety config & health check', () => {
  it('accepts valid production environment settings', () => {
    expect(() => validateProductionConfig(VALID_PROD_ENV)).not.toThrow();
  });

  it('refuses to start if REPO_DRIVER is not prisma in production', () => {
    expect(() =>
      validateProductionConfig({ ...VALID_PROD_ENV, REPO_DRIVER: 'memory' }),
    ).toThrow(/REPO_DRIVER/);
  });

  it('refuses to start if DATABASE_URL is missing or lacks sslmode=require', () => {
    expect(() =>
      validateProductionConfig({ ...VALID_PROD_ENV, DATABASE_URL: '' }),
    ).toThrow(/DATABASE_URL/);

    expect(() =>
      validateProductionConfig({
        ...VALID_PROD_ENV,
        DATABASE_URL: 'postgresql://u:p@ep-pooler.neon.tech/db',
      }),
    ).toThrow(/sslmode=require/);
  });

  it('refuses to start if DIRECT_URL is missing in production', () => {
    expect(() =>
      validateProductionConfig({ ...VALID_PROD_ENV, DIRECT_URL: '' }),
    ).toThrow(/DIRECT_URL/);
  });

  it('refuses to start if JWT_SECRET is missing, short, or an example value', () => {
    expect(() =>
      validateProductionConfig({ ...VALID_PROD_ENV, JWT_SECRET: '' }),
    ).toThrow(/JWT_SECRET/);

    expect(() =>
      validateProductionConfig({ ...VALID_PROD_ENV, JWT_SECRET: 'too-short' }),
    ).toThrow(/32 characters/);

    expect(() =>
      validateProductionConfig({
        ...VALID_PROD_ENV,
        JWT_SECRET: 'replace-with-a-long-random-secret-at-least-32-chars',
      }),
    ).toThrow(/example or placeholder/);
  });

  it('refuses to start if CORS_ORIGINS is empty, *, or contains localhost', () => {
    expect(() =>
      validateProductionConfig({ ...VALID_PROD_ENV, CORS_ORIGINS: '' }),
    ).toThrow(/CORS_ORIGINS/);

    expect(() =>
      validateProductionConfig({ ...VALID_PROD_ENV, CORS_ORIGINS: '*' }),
    ).toThrow(/wildcard/);

    expect(() =>
      validateProductionConfig({
        ...VALID_PROD_ENV,
        CORS_ORIGINS: 'http://localhost:5173',
      }),
    ).toThrow(/localhost/);
  });

  it('GET /api/health returns { status, db } and HSTS header', async () => {
    const { app } = makeTestApp();
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok', db: 'memory' });
    expect(res.headers['strict-transport-security']).toContain('max-age=31536000');

    const degradedApp = createApp({
      checkDbHealth: async () => 'down',
      enableRequestLogs: false,
    });
    const downRes = await request(degradedApp).get('/api/health');
    expect(downRes.status).toBe(503);
    expect(downRes.body).toEqual({ status: 'degraded', db: 'down' });
  });
});
