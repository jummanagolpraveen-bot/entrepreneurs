import { PrismaClient } from '@prisma/client';
import { createApp } from '../server/dist/app.js';
import { loadConfig } from '../server/dist/config.js';
import { createInMemoryRepositories } from '../server/dist/repositories/memory.js';
import {
  checkPrismaHealth,
  createPrismaRepositories,
} from '../server/dist/repositories/prisma.js';

declare global {
  // eslint-disable-next-line no-var
  var __cashRunwayPrisma: PrismaClient | undefined;
}

function getPrismaClient(): PrismaClient {
  if (!globalThis.__cashRunwayPrisma) {
    globalThis.__cashRunwayPrisma = new PrismaClient();
  }
  return globalThis.__cashRunwayPrisma;
}

const cfg = loadConfig();

const prisma = cfg.repoDriver === 'prisma' ? getPrismaClient() : null;
const repos = prisma
  ? createPrismaRepositories(prisma)
  : createInMemoryRepositories();

const app = createApp({
  repos,
  jwtSecret: cfg.jwtSecret,
  corsOrigins: cfg.corsOrigins,
  bcryptCost: cfg.bcryptCost,
  checkDbHealth: async () => {
    if (!prisma) return 'memory';
    return (await checkPrismaHealth(prisma)) ? 'up' : 'down';
  },
});

export default app;
