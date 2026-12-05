import dotenv from 'dotenv';

dotenv.config();

export type RepoDriver = 'memory' | 'prisma';

export interface AppConfig {
  port: number;
  nodeEnv: string;
  repoDriver: RepoDriver;
  jwtSecret: string;
  corsOrigins: string[];
  bcryptCost: number;
}

const DISALLOWED_EXAMPLE_SECRETS = new Set([
  'replace-with-a-long-random-secret-at-least-32-chars',
  'dev-only-secret-change-in-env-file',
  'test-jwt-secret-at-least-32-characters-long',
  'changeme',
  'secret',
]);

export function validateProductionConfig(env: NodeJS.ProcessEnv): void {
  if (env.NODE_ENV !== 'production') return;

  const errors: string[] = [];

  if (env.REPO_DRIVER !== 'prisma') {
    errors.push('REPO_DRIVER must be "prisma" in production.');
  }

  const dbUrl = (env.DATABASE_URL ?? '').trim();
  if (!dbUrl) {
    errors.push('DATABASE_URL is required in production.');
  } else if (!dbUrl.includes('sslmode=require')) {
    errors.push('DATABASE_URL must include sslmode=require in production.');
  }

  const directUrl = (env.DIRECT_URL ?? '').trim();
  if (!directUrl) {
    errors.push('DIRECT_URL is required in production for Prisma migrations.');
  }

  const jwtSecret = (env.JWT_SECRET ?? '').trim();
  if (!jwtSecret) {
    errors.push('JWT_SECRET is required in production.');
  } else if (jwtSecret.length < 32) {
    errors.push('JWT_SECRET must be at least 32 characters in production.');
  } else if (DISALLOWED_EXAMPLE_SECRETS.has(jwtSecret.toLowerCase())) {
    errors.push('JWT_SECRET cannot be an example or placeholder value in production.');
  }

  const rawOrigins = (env.CORS_ORIGINS ?? '').trim();
  const origins = rawOrigins
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);

  if (origins.length === 0) {
    errors.push('CORS_ORIGINS must be set to the exact front-end origin in production.');
  } else {
    if (origins.some((o) => o === '*' || o.includes('*'))) {
      errors.push('CORS_ORIGINS cannot contain wildcard "*" in production.');
    }
    if (origins.some((o) => o.toLowerCase().includes('localhost'))) {
      errors.push('CORS_ORIGINS cannot contain "localhost" in production.');
    }
  }

  if (errors.length > 0) {
    throw new Error(
      `Refusing to start in production due to unsafe configuration:\n- ${errors.join('\n- ')}`,
    );
  }
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): AppConfig {
  validateProductionConfig(env);

  const port = Number(env.PORT ?? 4000);
  const nodeEnv = env.NODE_ENV ?? 'development';
  const repoDriver: RepoDriver = env.REPO_DRIVER === 'prisma' ? 'prisma' : 'memory';
  const jwtSecret = (env.JWT_SECRET ?? '').trim();

  const rawOrigins =
    env.CORS_ORIGINS ?? 'http://localhost:5173,http://127.0.0.1:3000';
  const corsOrigins = rawOrigins
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);

  return {
    port: Number.isFinite(port) ? port : 4000,
    nodeEnv,
    repoDriver,
    jwtSecret: jwtSecret || 'dev-only-secret-change-in-env-file',
    corsOrigins,
    bcryptCost: 12,
  };
}
