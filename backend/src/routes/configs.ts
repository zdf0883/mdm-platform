import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../prisma';
import { asyncHandler, authenticate, requirePermissions } from '../middleware/auth';
import { ok, created, fail } from '../utils/http';
import { logOperation } from '../utils/audit';

const router = Router();
router.use(authenticate);

router.get(
  '/',
  requirePermissions('config:read'),
  asyncHandler(async (req, res) => {
    const category = String(req.query.category ?? '').trim();
    const where = category ? { category } : {};
    const configs = await prisma.config.findMany({ where, orderBy: { id: 'asc' } });
    return ok(res, configs);
  }),
);

const schema = z.object({
  configKey: z.string().min(1).max(128),
  configValue: z.string().default(''),
  description: z.string().max(255).optional().default(''),
  category: z.string().max(64).optional().default('general'),
  enabled: z.boolean().optional().default(true),
});

router.post(
  '/',
  requirePermissions('config:write'),
  asyncHandler(async (req, res) => {
    const data = schema.parse(req.body);
    const config = await prisma.config.create({ data });
    await logOperation({ req, action: 'create', resource: 'config', detail: config.configKey });
    return created(res, config);
  }),
);

router.put(
  '/:id',
  requirePermissions('config:write'),
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    const data = schema.partial().parse(req.body);
    const config = await prisma.config.update({
      where: { id },
      data: { ...data, version: { increment: 1 } },
    });
    await logOperation({ req, action: 'update', resource: 'config', detail: config.configKey });
    return ok(res, config);
  }),
);

router.delete(
  '/:id',
  requirePermissions('config:write'),
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    await prisma.config.delete({ where: { id } });
    await logOperation({ req, action: 'delete', resource: 'config', detail: String(id) });
    return ok(res, { deleted: true });
  }),
);

export default router;
