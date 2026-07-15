import { createApp } from './app';
import { env } from './env';
import { prisma } from './prisma';
import { logSystem } from './utils/audit';

async function main(): Promise<void> {
  const app = createApp();

  const server = app.listen(env.port, () => {
    // eslint-disable-next-line no-console
    console.log(`[mdm-backend] listening on http://0.0.0.0:${env.port} (${env.nodeEnv})`);
    // eslint-disable-next-line no-console
    console.log(`[mdm-backend] API docs at http://0.0.0.0:${env.port}/api/docs`);
    void logSystem('INFO', `Server started on port ${env.port}`);
  });

  // Periodically flag stale devices as offline.
  const interval = setInterval(() => {
    const threshold = new Date(Date.now() - env.deviceOfflineThresholdSeconds * 1000);
    prisma.device
      .updateMany({
        where: { isOnline: true, lastSeenAt: { lt: threshold } },
        data: { isOnline: false },
      })
      .catch(() => {
        /* ignore */
      });
  }, 60 * 1000);

  const shutdown = async (signal: string): Promise<void> => {
    // eslint-disable-next-line no-console
    console.log(`[mdm-backend] received ${signal}, shutting down`);
    clearInterval(interval);
    server.close();
    await prisma.$disconnect();
    process.exit(0);
  };

  process.on('SIGINT', () => void shutdown('SIGINT'));
  process.on('SIGTERM', () => void shutdown('SIGTERM'));
}

main().catch((err) => {
  // eslint-disable-next-line no-console
  console.error('[mdm-backend] fatal startup error', err);
  process.exit(1);
});
