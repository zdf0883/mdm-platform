import { prisma } from '../prisma';
import { Request } from 'express';

// Write an operation (audit) log entry. Never throws — logging must not break requests.
export async function logOperation(params: {
  req?: Request;
  action: string;
  resource?: string;
  detail?: string;
}): Promise<void> {
  try {
    const user = params.req?.user;
    await prisma.operationLog.create({
      data: {
        userId: user?.sub ?? null,
        username: user?.username ?? '',
        action: params.action,
        resource: params.resource ?? '',
        detail: params.detail ?? '',
        ip: params.req?.ip ?? '',
        userAgent: params.req?.get('user-agent') ?? '',
      },
    });
  } catch {
    /* swallow */
  }
}

// Write a server-side system log entry. Never throws.
export async function logSystem(
  level: 'DEBUG' | 'INFO' | 'WARN' | 'ERROR',
  message: string,
  meta: Record<string, unknown> = {},
  source = 'server',
): Promise<void> {
  try {
    await prisma.systemLog.create({
      data: { level, message, meta: meta as object, source },
    });
  } catch {
    /* swallow */
  }
}
