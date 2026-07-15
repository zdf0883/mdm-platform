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
  requirePermissions('policy:read'),
  asyncHandler(async (_req, res) => {
    const policies = await prisma.policy.findMany({ orderBy: { id: 'desc' } });
    return ok(res, policies);
  }),
);

router.get(
  '/:id',
  requirePermissions('policy:read'),
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    const policy = await prisma.policy.findUnique({ where: { id } });
    if (!policy) return fail(res, 404, 'Policy not found');
    return ok(res, policy);
  }),
);

const schema = z.object({
  name: z.string().min(1).max(128),
  description: z.string().max(255).optional().default(''),
  payload: z.record(z.unknown()).optional().default({}),
  enabled: z.boolean().optional().default(true),
});

router.post(
  '/',
  requirePermissions('policy:write'),
  asyncHandler(async (req, res) => {
    const data = schema.parse(req.body);
    const policy = await prisma.policy.create({ data: { ...data, payload: data.payload as object } });
    await logOperation({ req, action: 'create', resource: 'policy', detail: policy.name });
    return created(res, policy);
  }),
);

router.put(
  '/:id',
  requirePermissions('policy:write'),
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    const data = schema.partial().parse(req.body);
    const patch: Record<string, unknown> = { ...data, version: { increment: 1 } };
    if (data.payload) patch.payload = data.payload as object;
    const policy = await prisma.policy.update({ where: { id }, data: patch });
    await logOperation({ req, action: 'update', resource: 'policy', detail: policy.name });
    return ok(res, policy);
  }),
);

router.delete(
  '/:id',
  requirePermissions('policy:write'),
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    await prisma.policy.delete({ where: { id } });
    await logOperation({ req, action: 'delete', resource: 'policy', detail: String(id) });
    return ok(res, { deleted: true });
  }),
);

export default router;
