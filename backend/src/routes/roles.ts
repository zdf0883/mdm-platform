import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../prisma';
import { asyncHandler, authenticate, requirePermissions } from '../middleware/auth';
import { ok, created, fail } from '../utils/http';
import { logOperation } from '../utils/audit';

const router = Router();
router.use(authenticate);

// ---- Roles ----

router.get(
  '/',
  requirePermissions('role:read'),
  asyncHandler(async (_req, res) => {
    const roles = await prisma.role.findMany({
      orderBy: { id: 'asc' },
      include: {
        rolePermissions: { include: { permission: true } },
        _count: { select: { users: true } },
      },
    });
    const data = roles.map((r) => ({
      id: r.id,
      name: r.name,
      description: r.description,
      isSystem: r.isSystem,
      userCount: r._count.users,
      permissions: r.rolePermissions.map((rp) => rp.permission.code),
    }));
    return ok(res, data);
  }),
);

// ---- Permissions catalogue ----

router.get(
  '/permissions/all',
  requirePermissions('role:read'),
  asyncHandler(async (_req, res) => {
    const perms = await prisma.permission.findMany({ orderBy: { id: 'asc' } });
    return ok(res, perms);
  }),
);

const createSchema = z.object({
  name: z.string().min(2).max(64),
  description: z.string().max(255).optional().default(''),
  permissionCodes: z.array(z.string()).optional().default([]),
});

router.post(
  '/',
  requirePermissions('role:write'),
  asyncHandler(async (req, res) => {
    const data = createSchema.parse(req.body);
    const perms = await prisma.permission.findMany({
      where: { code: { in: data.permissionCodes } },
    });
    const role = await prisma.role.create({
      data: {
        name: data.name,
        description: data.description,
        rolePermissions: {
          create: perms.map((p) => ({ permissionId: p.id })),
        },
      },
    });
    await logOperation({ req, action: 'create', resource: 'role', detail: role.name });
    return created(res, role);
  }),
);

const updateSchema = z.object({
  description: z.string().max(255).optional(),
  permissionCodes: z.array(z.string()).optional(),
});

router.put(
  '/:id',
  requirePermissions('role:write'),
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    const data = updateSchema.parse(req.body);
    const role = await prisma.role.findUnique({ where: { id } });
    if (!role) return fail(res, 404, 'Role not found');

    await prisma.$transaction(async (tx) => {
      if (data.description !== undefined) {
        await tx.role.update({ where: { id }, data: { description: data.description } });
      }
      if (data.permissionCodes) {
        const perms = await tx.permission.findMany({
          where: { code: { in: data.permissionCodes } },
        });
        await tx.rolePermission.deleteMany({ where: { roleId: id } });
        await tx.rolePermission.createMany({
          data: perms.map((p) => ({ roleId: id, permissionId: p.id })),
          skipDuplicates: true,
        });
      }
    });
    await logOperation({ req, action: 'update', resource: 'role', detail: role.name });
    return ok(res, { updated: true });
  }),
);

router.delete(
  '/:id',
  requirePermissions('role:write'),
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    const role = await prisma.role.findUnique({ where: { id }, include: { _count: { select: { users: true } } } });
    if (!role) return fail(res, 404, 'Role not found');
    if (role.isSystem) return fail(res, 400, 'Cannot delete a system role');
    if (role._count.users > 0) return fail(res, 400, 'Role still has assigned users');
    await prisma.role.delete({ where: { id } });
    await logOperation({ req, action: 'delete', resource: 'role', detail: role.name });
    return ok(res, { deleted: true });
  }),
);

export default router;
