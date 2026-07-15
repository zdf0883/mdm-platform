import { Router } from 'express';
import { prisma } from '../prisma';
import { asyncHandler, authenticate, requirePermissions } from '../middleware/auth';
import { ok } from '../utils/http';
import { env } from '../env';

const router = Router();
router.use(authenticate);

/**
 * @openapi
 * /api/dashboard/stats:
 *   get:
 *     tags: [Dashboard]
 *     summary: Aggregate dashboard statistics
 *     security: [{ bearerAuth: [] }]
 */
router.get(
  '/stats',
  requirePermissions('dashboard:read'),
  asyncHandler(async (_req, res) => {
    const thresholdDate = new Date(Date.now() - env.deviceOfflineThresholdSeconds * 1000);
    const [
      userCount,
      deviceTotal,
      deviceOnline,
      keywordCount,
      hitTotal,
      hitUnack,
      devicesByStatus,
    ] = await Promise.all([
      prisma.user.count(),
      prisma.device.count(),
      prisma.device.count({ where: { lastSeenAt: { gte: thresholdDate } } }),
      prisma.keyword.count({ where: { enabled: true } }),
      prisma.keywordHit.count(),
      prisma.keywordHit.count({ where: { acknowledged: false } }),
      prisma.device.groupBy({ by: ['status'], _count: { _all: true } }),
    ]);

    // Recent 10 operation logs for the activity feed.
    const recentOps = await prisma.operationLog.findMany({
      orderBy: { id: 'desc' },
      take: 10,
    });

    return ok(res, {
      users: userCount,
      devices: { total: deviceTotal, online: deviceOnline, offline: deviceTotal - deviceOnline },
      keywords: keywordCount,
      hits: { total: hitTotal, unacknowledged: hitUnack },
      devicesByStatus: devicesByStatus.map((d) => ({ status: d.status, count: d._count._all })),
      recentActivity: recentOps.map((o) => ({
        id: Number(o.id),
        username: o.username,
        action: o.action,
        resource: o.resource,
        detail: o.detail,
        createdAt: o.createdAt,
      })),
    });
  }),
);

export default router;
