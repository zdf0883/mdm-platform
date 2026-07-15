import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../prisma';
import { asyncHandler, authenticate, requirePermissions } from '../middleware/auth';
import { ok, created, fail, paginate } from '../utils/http';
import { logOperation } from '../utils/audit';

const router = Router();
router.use(authenticate);

// ============ Categories ============

router.get(
  '/categories',
  requirePermissions('keyword:read'),
  asyncHandler(async (_req, res) => {
    const cats = await prisma.keywordCategory.findMany({
      orderBy: { id: 'asc' },
      include: { _count: { select: { keywords: true } } },
    });
    return ok(
      res,
      cats.map((c) => ({
        id: c.id,
        name: c.name,
        description: c.description,
        keywordCount: c._count.keywords,
      })),
    );
  }),
);

const catSchema = z.object({
  name: z.string().min(1).max(128),
  description: z.string().max(255).optional().default(''),
});

router.post(
  '/categories',
  requirePermissions('keyword:write'),
  asyncHandler(async (req, res) => {
    const data = catSchema.parse(req.body);
    const cat = await prisma.keywordCategory.create({ data });
    await logOperation({ req, action: 'create', resource: 'keyword-category', detail: cat.name });
    return created(res, cat);
  }),
);

router.put(
  '/categories/:id',
  requirePermissions('keyword:write'),
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    const data = catSchema.partial().parse(req.body);
    const cat = await prisma.keywordCategory.update({ where: { id }, data });
    await logOperation({ req, action: 'update', resource: 'keyword-category', detail: cat.name });
    return ok(res, cat);
  }),
);

router.delete(
  '/categories/:id',
  requirePermissions('keyword:write'),
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    await prisma.keywordCategory.delete({ where: { id } });
    await logOperation({ req, action: 'delete', resource: 'keyword-category', detail: String(id) });
    return ok(res, { deleted: true });
  }),
);

// ============ Keywords ============

/**
 * @openapi
 * /api/keywords:
 *   get:
 *     tags: [Keywords]
 *     summary: List keywords (paginated, filter by category/enabled/severity/q)
 *     security: [{ bearerAuth: [] }]
 */
router.get(
  '/',
  requirePermissions('keyword:read'),
  asyncHandler(async (req, res) => {
    const { skip, take, page, pageSize } = paginate(req.query);
    const q = String(req.query.q ?? '').trim();
    const categoryId = req.query.categoryId ? Number(req.query.categoryId) : undefined;
    const enabled =
      req.query.enabled === undefined ? undefined : req.query.enabled === 'true';
    const severity = String(req.query.severity ?? '').trim();

    const where: Record<string, unknown> = {};
    if (q) where.term = { contains: q, mode: 'insensitive' };
    if (categoryId) where.categoryId = categoryId;
    if (enabled !== undefined) where.enabled = enabled;
    if (severity) where.severity = severity;

    const [items, total] = await Promise.all([
      prisma.keyword.findMany({
        where,
        skip,
        take,
        orderBy: { id: 'desc' },
        include: { category: { select: { id: true, name: true } } },
      }),
      prisma.keyword.count({ where }),
    ]);
    return ok(res, { items, total, page, pageSize });
  }),
);

const kwSchema = z.object({
  term: z.string().min(1).max(255),
  categoryId: z.number().int().positive().nullable().optional(),
  severity: z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']).optional().default('MEDIUM'),
  matchType: z.enum(['CONTAINS', 'EXACT', 'REGEX']).optional().default('CONTAINS'),
  enabled: z.boolean().optional().default(true),
  description: z.string().max(255).optional().default(''),
});

router.post(
  '/',
  requirePermissions('keyword:write'),
  asyncHandler(async (req, res) => {
    const data = kwSchema.parse(req.body);
    const kw = await prisma.keyword.create({ data });
    await logOperation({ req, action: 'create', resource: 'keyword', detail: kw.term });
    return created(res, kw);
  }),
);

router.put(
  '/:id',
  requirePermissions('keyword:write'),
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    const data = kwSchema.partial().parse(req.body);
    // Bump version so clients know to re-sync.
    const kw = await prisma.keyword.update({
      where: { id },
      data: { ...data, version: { increment: 1 } },
    });
    await logOperation({ req, action: 'update', resource: 'keyword', detail: kw.term });
    return ok(res, kw);
  }),
);

// Toggle enable/disable quickly.
router.patch(
  '/:id/toggle',
  requirePermissions('keyword:write'),
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    const existing = await prisma.keyword.findUnique({ where: { id } });
    if (!existing) return fail(res, 404, 'Keyword not found');
    const kw = await prisma.keyword.update({
      where: { id },
      data: { enabled: !existing.enabled, version: { increment: 1 } },
    });
    await logOperation({
      req,
      action: kw.enabled ? 'enable' : 'disable',
      resource: 'keyword',
      detail: kw.term,
    });
    return ok(res, kw);
  }),
);

router.delete(
  '/:id',
  requirePermissions('keyword:write'),
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    await prisma.keyword.delete({ where: { id } });
    await logOperation({ req, action: 'delete', resource: 'keyword', detail: String(id) });
    return ok(res, { deleted: true });
  }),
);

export default router;
