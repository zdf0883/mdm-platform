import bcrypt from 'bcryptjs';
import { prisma } from '../prisma';
import { signToken, JwtPayload } from '../utils/jwt';

// Resolve the flattened permission codes for a role.
export async function getRolePermissions(roleId: number): Promise<string[]> {
  const rows = await prisma.rolePermission.findMany({
    where: { roleId },
    include: { permission: true },
  });
  return rows.map((r) => r.permission.code);
}

export interface LoginResult {
  token: string;
  user: {
    id: number;
    username: string;
    fullName: string;
    email: string;
    role: string;
    permissions: string[];
  };
}

export async function login(
  username: string,
  password: string,
): Promise<LoginResult | null> {
  const user = await prisma.user.findUnique({
    where: { username },
    include: { role: true },
  });
  if (!user || !user.enabled) return null;

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) return null;

  const permissions = await getRolePermissions(user.roleId);
  const payload: JwtPayload = {
    sub: user.id,
    username: user.username,
    role: user.role.name,
    permissions,
  };
  const token = signToken(payload);

  await prisma.user.update({
    where: { id: user.id },
    data: { lastLoginAt: new Date() },
  });

  return {
    token,
    user: {
      id: user.id,
      username: user.username,
      fullName: user.fullName,
      email: user.email,
      role: user.role.name,
      permissions,
    },
  };
}

export async function getProfile(userId: number) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: { role: true },
  });
  if (!user) return null;
  const permissions = await getRolePermissions(user.roleId);
  return {
    id: user.id,
    username: user.username,
    fullName: user.fullName,
    email: user.email,
    department: user.department,
    phone: user.phone,
    role: user.role.name,
    permissions,
    lastLoginAt: user.lastLoginAt,
  };
}

export async function changePassword(
  userId: number,
  oldPassword: string,
  newPassword: string,
): Promise<boolean> {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) return false;
  const valid = await bcrypt.compare(oldPassword, user.passwordHash);
  if (!valid) return false;
  const passwordHash = await bcrypt.hash(newPassword, 10);
  await prisma.user.update({ where: { id: userId }, data: { passwordHash } });
  return true;
}
