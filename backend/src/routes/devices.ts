import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../prisma';
import { asyncHandler, authenticate, requirePermissions } from '../middleware/auth';
import { ok, fail, paginate } from '../utils/http';
import { logOperation } from '../utils/audit';
import { env } from '../env';

const router = Router();
router.use(authenticate);

// Compute derived online flag based on lastSeenAt threshold.
function withOnline<T extends { lastSeenAt: Date | null }>(d: T): T & { online: boolean } {
  const online =
    !!d.lastSeenAt &&
    Date.now() - new Date(d.lastSeenAt).getTime() <
      env.deviceOfflineThresholdSeconds * 1000;
  return { ...d, online };
}

/**
 * @openapi
 * /api/devices:
 *   get:
 *     tags: [Devices]
 *     summary: List devices (paginated; filter by status/online/q)
 *     security: [{ bearerAuth: [] }]
 */
router.get(
  '/',
  requirePermissions('device:read'),
  asyncHandler(async (req, res) => {
    const { skip, take, page, pageSize } = paginate(req.query);
    const q = String(req.query.q ?? '').trim();
    const status = String(req.query.status ?? '').trim();
    const where: Record<string, unknown> = {};
    if (q) {
      where.OR = [
        { name: { contains: q, mode: 'insensitive' } },
        { deviceUid: { contains: q, mode: 'insensitive' } },
        { serialNumber: { contains: q, mode: 'insensitive' } },
      ];
    }
    if (status) where.status = status;

    const [rows, total] = await Promise.all([
      prisma.device.findMany({
        where,
        skip,
        take,
        orderBy: { id: 'desc' },
        include: { owner: { select: { id: true, username: true, fullName: true } } },
      }),
      prisma.device.count({ where }),
    ]);
    return ok(res, { items: rows.map(withOnline), total, page, pageSize });
  }),
);

/**
 * @openapi
 * /api/devices/online-summary:
 *   get:
 *     tags: [Devices]
 *     summary: Online/offline counts
 *     security: [{ bearerAuth: [] }]
 */
router.get(
  '/online-summary',
  requirePermissions('device:read'),
  asyncHandler(async (_req, res) => {
    const thresholdDate = new Date(Date.now() - env.deviceOfflineThresholdSeconds * 1000);
    const [total, online] = await Promise.all([
      prisma.device.count(),
      prisma.device.count({ where: { lastSeenAt: { gte: thresholdDate } } }),
    ]);
    return ok(res, { total, online, offline: total - online });
  }),
);

router.get(
  '/:id',
  requirePermissions('device:read'),
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    const device = await prisma.device.findUnique({
      where: { id },
      include: {
        owner: { select: { id: true, username: true, fullName: true } },
        devicePolicies: { include: { policy: true } },
      },
    });
    if (!device) return fail(res, 404, 'Device not found');
    return ok(res, withOnline(device));
  }),
);

const updateSchema = z.object({
  name: z.string().max(128).optional(),
  status: z.enum(['PENDING', 'ACTIVE', 'INACTIVE', 'LOST', 'RETIRED']).optional(),
  ownerUserId: z.number().int().positive().nullable().optional(),
});

router.put(
  '/:id',
  requirePermissions('device:write'),
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    const data = updateSchema.parse(req.body);
    const device = await prisma.device.update({ where: { id }, data });
    await logOperation({ req, action: 'update', resource: 'device', detail: device.deviceUid });
    return ok(res, withOnline(device));
  }),
);

// Assign / replace policies for a device.
const assignSchema = z.object({ policyIds: z.array(z.number().int().positive()) });

router.post(
  '/:id/policies',
  requirePermissions('device:write'),
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    const { policyIds } = assignSchema.parse(req.body);
    await prisma.$transaction(async (tx) => {
      await tx.devicePolicy.deleteMany({ where: { deviceId: id } });
      await tx.devicePolicy.createMany({
        data: policyIds.map((pid) => ({ deviceId: id, policyId: pid })),
        skipDuplicates: true,
      });
    });
    await logOperation({ req, action: 'assign-policies', resource: 'device', detail: String(id) });
    return ok(res, { assigned: policyIds.length });
  }),
);

router.delete(
  '/:id',
  requirePermissions('device:write'),
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    await prisma.device.delete({ where: { id } });
    await logOperation({ req, action: 'delete', resource: 'device', detail: String(id) });
    return ok(res, { deleted: true });
  }),
);

export default router;
