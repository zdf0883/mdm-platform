import { Router } from 'express';
import { prisma } from '../prisma';
import { asyncHandler, authenticate, requirePermissions } from '../middleware/auth';
import { ok, paginate, serialize } from '../utils/http';
import { toCsv } from '../utils/csv';
import { logOperation } from '../utils/audit';

const router = Router();
router.use(authenticate);

// ---- System logs ----
router.get(
  '/system',
  requirePermissions('log:read'),
  asyncHandler(async (req, res) => {
    const { skip, take, page, pageSize } = paginate(req.query);
    const level = String(req.query.level ?? '').trim();
    const q = String(req.query.q ?? '').trim();
    const where: Record<string, unknown> = {};
    if (level) where.level = level;
    if (q) where.message = { contains: q, mode: 'insensitive' };
    const [items, total] = await Promise.all([
      prisma.systemLog.findMany({ where, skip, take, orderBy: { id: 'desc' } }),
      prisma.systemLog.count({ where }),
    ]);
    return ok(res, serialize({ items, total, page, pageSize }));
  }),
);

// ---- Operation logs (audit) ----
router.get(
  '/operation',
  requirePermissions('log:read'),
  asyncHandler(async (req, res) => {
    const { skip, take, page, pageSize } = paginate(req.query);
    const q = String(req.query.q ?? '').trim();
    const action = String(req.query.action ?? '').trim();
    const where: Record<string, unknown> = {};
    if (action) where.action = action;
    if (q) {
      where.OR = [
        { username: { contains: q, mode: 'insensitive' } },
        { resource: { contains: q, mode: 'insensitive' } },
        { detail: { contains: q, mode: 'insensitive' } },
      ];
    }
    const [items, total] = await Promise.all([
      prisma.operationLog.findMany({ where, skip, take, orderBy: { id: 'desc' } }),
      prisma.operationLog.count({ where }),
    ]);
    return ok(res, serialize({ items, total, page, pageSize }));
  }),
);

// ---- Device logs (uploaded from clients) ----
router.get(
  '/device',
  requirePermissions('log:read'),
  asyncHandler(async (req, res) => {
    const { skip, take, page, pageSize } = paginate(req.query);
    const level = String(req.query.level ?? '').trim();
    const deviceUid = String(req.query.deviceUid ?? '').trim();
    const where: Record<string, unknown> = {};
    if (level) where.level = level;
    if (deviceUid) where.deviceUid = { contains: deviceUid, mode: 'insensitive' };
    const [items, total] = await Promise.all([
      prisma.deviceLog.findMany({ where, skip, take, orderBy: { id: 'desc' } }),
      prisma.deviceLog.count({ where }),
    ]);
    return ok(res, serialize({ items, total, page, pageSize }));
  }),
);

// ---- Export operation logs as CSV ----
router.get(
  '/operation/export',
  requirePermissions('export:read'),
  asyncHandler(async (req, res) => {
    const rows = await prisma.operationLog.findMany({ orderBy: { id: 'desc' }, take: 10000 });
    const csv = toCsv(
      rows.map((r) => ({
        id: Number(r.id),
        username: r.username,
        action: r.action,
        resource: r.resource,
        detail: r.detail,
        ip: r.ip,
        createdAt: r.createdAt.toISOString(),
      })),
      ['id', 'username', 'action', 'resource', 'detail', 'ip', 'createdAt'],
    );
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="operation-logs.csv"');
    await logOperation({ req, action: 'export', resource: 'operation-log' });
    return res.send(csv);
  }),
);

export default router;
