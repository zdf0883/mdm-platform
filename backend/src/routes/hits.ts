import { Router } from 'express';
import { prisma } from '../prisma';
import { asyncHandler, authenticate, requirePermissions } from '../middleware/auth';
import { ok, fail, paginate, serialize } from '../utils/http';
import { logOperation } from '../utils/audit';
import { toCsv } from '../utils/csv';

const router = Router();
router.use(authenticate);

function buildWhere(query: Record<string, unknown>): Record<string, unknown> {
  const where: Record<string, unknown> = {};
  const q = String(query.q ?? '').trim();
  const severity = String(query.severity ?? '').trim();
  const deviceUid = String(query.deviceUid ?? '').trim();
  const sourceModule = String(query.sourceModule ?? '').trim();
  const acknowledged =
    query.acknowledged === undefined ? undefined : query.acknowledged === 'true';

  if (q) {
    where.OR = [
      { keywordTerm: { contains: q, mode: 'insensitive' } },
      { matchedText: { contains: q, mode: 'insensitive' } },
    ];
  }
  if (severity) where.severity = severity;
  if (deviceUid) where.deviceUid = { contains: deviceUid, mode: 'insensitive' };
  if (sourceModule) where.sourceModule = { contains: sourceModule, mode: 'insensitive' };
  if (acknowledged !== undefined) where.acknowledged = acknowledged;

  const from = query.from ? new Date(String(query.from)) : undefined;
  const to = query.to ? new Date(String(query.to)) : undefined;
  if (from || to) {
    where.occurredAt = {
      ...(from ? { gte: from } : {}),
      ...(to ? { lte: to } : {}),
    };
  }
  return where;
}

/**
 * @openapi
 * /api/hits:
 *   get:
 *     tags: [KeywordHits]
 *     summary: Query keyword hits (search, filter, paginate)
 *     security: [{ bearerAuth: [] }]
 */
router.get(
  '/',
  requirePermissions('hit:read'),
  asyncHandler(async (req, res) => {
    const { skip, take, page, pageSize } = paginate(req.query);
    const where = buildWhere(req.query);
    const [items, total] = await Promise.all([
      prisma.keywordHit.findMany({
        where,
        skip,
        take,
        orderBy: { occurredAt: 'desc' },
        include: { device: { select: { id: true, name: true, deviceUid: true } } },
      }),
      prisma.keywordHit.count({ where }),
    ]);
    return ok(res, serialize({ items, total, page, pageSize }));
  }),
);

/**
 * @openapi
 * /api/hits/stats:
 *   get:
 *     tags: [KeywordHits]
 *     summary: Aggregate hit statistics (by severity, top keywords, recent trend)
 *     security: [{ bearerAuth: [] }]
 */
router.get(
  '/stats',
  requirePermissions('hit:read'),
  asyncHandler(async (_req, res) => {
    const bySeverity = await prisma.keywordHit.groupBy({
      by: ['severity'],
      _count: { _all: true },
    });
    const byModule = await prisma.keywordHit.groupBy({
      by: ['sourceModule'],
      _count: { _all: true },
      orderBy: { _count: { sourceModule: 'desc' } },
      take: 10,
    });
    const topKeywords = await prisma.keywordHit.groupBy({
      by: ['keywordTerm'],
      _count: { _all: true },
      orderBy: { _count: { keywordTerm: 'desc' } },
      take: 10,
    });
    const total = await prisma.keywordHit.count();
    const unacknowledged = await prisma.keywordHit.count({ where: { acknowledged: false } });

    return ok(res, {
      total,
      unacknowledged,
      bySeverity: bySeverity.map((s) => ({ severity: s.severity, count: s._count._all })),
      byModule: byModule.map((m) => ({ module: m.sourceModule, count: m._count._all })),
      topKeywords: topKeywords.map((k) => ({ term: k.keywordTerm, count: k._count._all })),
    });
  }),
);

// Alerts: unacknowledged HIGH/CRITICAL hits.
router.get(
  '/alerts',
  requirePermissions('hit:read'),
  asyncHandler(async (req, res) => {
    const { skip, take, page, pageSize } = paginate(req.query);
    const where = {
      acknowledged: false,
      severity: { in: ['HIGH', 'CRITICAL'] as ('HIGH' | 'CRITICAL')[] },
    };
    const [items, total] = await Promise.all([
      prisma.keywordHit.findMany({ where, skip, take, orderBy: { occurredAt: 'desc' } }),
      prisma.keywordHit.count({ where }),
    ]);
    return ok(res, serialize({ items, total, page, pageSize }));
  }),
);

// Acknowledge a hit (or all matching filter).
router.patch(
  '/:id/ack',
  requirePermissions('hit:write'),
  asyncHandler(async (req, res) => {
    const id = BigInt(req.params.id);
    const hit = await prisma.keywordHit.update({
      where: { id },
      data: { acknowledged: true },
    });
    await logOperation({ req, action: 'acknowledge', resource: 'keyword-hit', detail: String(id) });
    return ok(res, serialize(hit));
  }),
);

/**
 * @openapi
 * /api/hits/export:
 *   get:
 *     tags: [KeywordHits]
 *     summary: Export keyword hits as CSV
 *     security: [{ bearerAuth: [] }]
 */
router.get(
  '/export',
  requirePermissions('export:read'),
  asyncHandler(async (req, res) => {
    const where = buildWhere(req.query);
    const rows = await prisma.keywordHit.findMany({
      where,
      orderBy: { occurredAt: 'desc' },
      take: 10000,
    });
    const csv = toCsv(
      rows.map((r) => ({
        id: Number(r.id),
        keyword: r.keywordTerm,
        severity: r.severity,
        deviceUid: r.deviceUid,
        sourceModule: r.sourceModule,
        matchedText: r.matchedText,
        occurredAt: r.occurredAt.toISOString(),
        acknowledged: r.acknowledged,
      })),
      ['id', 'keyword', 'severity', 'deviceUid', 'sourceModule', 'matchedText', 'occurredAt', 'acknowledged'],
    );
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="keyword-hits.csv"');
    await logOperation({ req, action: 'export', resource: 'keyword-hit' });
    return res.send(csv);
  }),
);

export default router;
