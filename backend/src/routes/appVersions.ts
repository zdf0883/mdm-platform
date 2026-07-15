import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../prisma';
import { asyncHandler, authenticate, requirePermissions } from '../middleware/auth';
import { ok, created } from '../utils/http';
import { logOperation } from '../utils/audit';

const router = Router();
router.use(authenticate);

router.get(
  '/',
  requirePermissions('config:read'),
  asyncHandler(async (_req, res) => {
    const versions = await prisma.appVersion.findMany({ orderBy: { versionCode: 'desc' } });
    return ok(res, versions);
  }),
);

const schema = z.object({
  versionName: z.string().min(1).max(32),
  versionCode: z.number().int().positive(),
  downloadUrl: z.string().max(512).optional().default(''),
  changelog: z.string().optional().default(''),
  forceUpdate: z.boolean().optional().default(false),
  enabled: z.boolean().optional().default(true),
});

router.post(
  '/',
  requirePermissions('config:write'),
  asyncHandler(async (req, res) => {
    const data = schema.parse(req.body);
    const v = await prisma.appVersion.create({ data });
    await logOperation({ req, action: 'create', resource: 'app-version', detail: data.versionName });
    return created(res, v);
  }),
);

router.put(
  '/:id',
  requirePermissions('config:write'),
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    const data = schema.partial().parse(req.body);
    const v = await prisma.appVersion.update({ where: { id }, data });
    await logOperation({ req, action: 'update', resource: 'app-version', detail: String(id) });
    return ok(res, v);
  }),
);

router.delete(
  '/:id',
  requirePermissions('config:write'),
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    await prisma.appVersion.delete({ where: { id } });
    await logOperation({ req, action: 'delete', resource: 'app-version', detail: String(id) });
    return ok(res, { deleted: true });
  }),
);

export default router;
