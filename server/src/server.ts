import { PrismaClient } from '@prisma/client';
import { createApp } from './app.js';
import { loadConfig } from './config.js';
import { createInMemoryRepositories } from './repositories/memory.js';
import { checkPrismaHealth, createPrismaRepositories } from './repositories/prisma.js';

const cfg = loadConfig();

let prisma: PrismaClient | null = null;
const repos =
  cfg.repoDriver === 'prisma'
    ? (() => {
        prisma = new PrismaClient();
        return createPrismaRepositories(prisma);
      })()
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

const server = app.listen(cfg.port, () => {
  console.log(
    JSON.stringify({
      level: 'info',
      event: 'server_started',
      port: cfg.port,
      repoDriver: cfg.repoDriver,
      nodeEnv: cfg.nodeEnv,
      timestamp: new Date().toISOString(),
    }),
  );
});

let shuttingDown = false;
async function shutdown(signal: string): Promise<void> {
  if (shuttingDown) return;
  shuttingDown = true;

  console.log(
    JSON.stringify({
      level: 'info',
      event: 'shutdown_initiated',
      signal,
      timestamp: new Date().toISOString(),
    }),
  );

  await new Promise<void>((resolve) => {
    server.close(() => resolve());
  });

  if (prisma) {
    await prisma.$disconnect();
  }

  process.exit(0);
}

process.on('SIGTERM', () => {
  void shutdown('SIGTERM');
});
process.on('SIGINT', () => {
  void shutdown('SIGINT');
});
