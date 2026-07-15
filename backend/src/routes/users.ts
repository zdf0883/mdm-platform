import { Router } from 'express';
import { z } from 'zod';
import bcrypt from 'bcryptjs';
import { prisma } from '../prisma';
import { asyncHandler, authenticate, requirePermissions } from '../middleware/auth';
import { ok, created, fail, paginate } from '../utils/http';
import { logOperation } from '../utils/audit';

const router = Router();
router.use(authenticate);

const userSelect = {
  id: true,
  username: true,
  email: true,
  fullName: true,
  department: true,
  phone: true,
  enabled: true,
  roleId: true,
  lastLoginAt: true,
  createdAt: true,
  role: { select: { id: true, name: true } },
} as const;

/**
 * @openapi
 * /api/users:
 *   get:
 *     tags: [Users]
 *     summary: List users (paginated, searchable)
 *     security: [{ bearerAuth: [] }]
 */
router.get(
  '/',
  requirePermissions('user:read'),
  asyncHandler(async (req, res) => {
    const { skip, take, page, pageSize } = paginate(req.query);
    const q = String(req.query.q ?? '').trim();
    const where = q
      ? {
          OR: [
            { username: { contains: q, mode: 'insensitive' as const } },
            { email: { contains: q, mode: 'insensitive' as const } },
            { fullName: { contains: q, mode: 'insensitive' as const } },
          ],
        }
      : {};
    const [items, total] = await Promise.all([
      prisma.user.findMany({ where, select: userSelect, skip, take, orderBy: { id: 'asc' } }),
      prisma.user.count({ where }),
    ]);
    return ok(res, { items, total, page, pageSize });
  }),
);

/**
 * @openapi
 * /api/users/{id}:
 *   get:
 *     tags: [Users]
 *     summary: Get a single user
 *     security: [{ bearerAuth: [] }]
 */
router.get(
  '/:id',
  requirePermissions('user:read'),
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    const user = await prisma.user.findUnique({ where: { id }, select: userSelect });
    if (!user) return fail(res, 404, 'User not found');
    return ok(res, user);
  }),
);

const createSchema = z.object({
  username: z.string().min(3).max(64),
  email: z.string().email(),
  password: z.string().min(6),
  fullName: z.string().max(128).optional().default(''),
  roleId: z.number().int().positive(),
  department: z.string().max(128).optional().default(''),
  phone: z.string().max(32).optional().default(''),
  enabled: z.boolean().optional().default(true),
});

router.post(
  '/',
  requirePermissions('user:write'),
  asyncHandler(async (req, res) => {
    const data = createSchema.parse(req.body);
    const passwordHash = await bcrypt.hash(data.password, 10);
    const user = await prisma.user.create({
      data: {
        username: data.username,
        email: data.email,
        fullName: data.fullName,
        passwordHash,
        roleId: data.roleId,
        department: data.department,
        phone: data.phone,
        enabled: data.enabled,
      },
      select: userSelect,
    });
    await logOperation({ req, action: 'create', resource: 'user', detail: user.username });
    return created(res, user);
  }),
);

const updateSchema = z.object({
  email: z.string().email().optional(),
  fullName: z.string().max(128).optional(),
  roleId: z.number().int().positive().optional(),
  department: z.string().max(128).optional(),
  phone: z.string().max(32).optional(),
  enabled: z.boolean().optional(),
  password: z.string().min(6).optional(),
});

router.put(
  '/:id',
  requirePermissions('user:write'),
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    const data = updateSchema.parse(req.body);
    const patch: Record<string, unknown> = { ...data };
    if (data.password) {
      patch.passwordHash = await bcrypt.hash(data.password, 10);
      delete patch.password;
    }
    const user = await prisma.user.update({ where: { id }, data: patch, select: userSelect });
    await logOperation({ req, action: 'update', resource: 'user', detail: user.username });
    return ok(res, user);
  }),
);

router.delete(
  '/:id',
  requirePermissions('user:write'),
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    if (id === req.user!.sub) return fail(res, 400, 'Cannot delete yourself');
    await prisma.user.delete({ where: { id } });
    await logOperation({ req, action: 'delete', resource: 'user', detail: String(id) });
    return ok(res, { deleted: true });
  }),
);

export default router;
