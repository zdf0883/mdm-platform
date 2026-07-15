import { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';
import { Prisma } from '@prisma/client';
import { fail } from '../utils/http';
import { logSystem } from '../utils/audit';

// 404 handler for unmatched routes.
export function notFound(req: Request, res: Response): void {
  fail(res, 404, `Route not found: ${req.method} ${req.originalUrl}`);
}

// Centralized error handler.
export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  _next: NextFunction,
): void {
  if (err instanceof ZodError) {
    const msg = err.errors
      .map((e) => `${e.path.join('.')}: ${e.message}`)
      .join('; ');
    fail(res, 400, `Validation error: ${msg}`);
    return;
  }

  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === 'P2002') {
      fail(res, 409, 'A record with the same unique field already exists');
      return;
    }
    if (err.code === 'P2025') {
      fail(res, 404, 'Record not found');
      return;
    }
    fail(res, 400, `Database error: ${err.code}`);
    return;
  }

  const message = err instanceof Error ? err.message : 'Internal server error';
  // Best-effort persist; do not await to keep the response fast.
  void logSystem('ERROR', message, {
    stack: err instanceof Error ? err.stack : undefined,
  });
  // eslint-disable-next-line no-console
  console.error('[error]', err);
  fail(res, 500, message);
}
