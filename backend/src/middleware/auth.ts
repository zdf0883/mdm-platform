import { Request, Response, NextFunction } from 'express';
import { verifyToken } from '../utils/jwt';
import { fail } from '../utils/http';

// Wrap an async route handler so rejected promises reach the error middleware.
export function asyncHandler(
  fn: (req: Request, res: Response, next: NextFunction) => Promise<unknown>,
) {
  return (req: Request, res: Response, next: NextFunction): void => {
    fn(req, res, next).catch(next);
  };
}

// Verify a Bearer JWT and attach the decoded payload to req.user.
export function authenticate(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  const header = req.headers.authorization ?? '';
  const [scheme, token] = header.split(' ');
  if (scheme !== 'Bearer' || !token) {
    fail(res, 401, 'Missing or malformed Authorization header');
    return;
  }
  try {
    req.user = verifyToken(token);
    next();
  } catch {
    fail(res, 401, 'Invalid or expired token');
  }
}

// Require that the authenticated user holds ALL of the given permissions.
export function requirePermissions(...required: string[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const perms = req.user?.permissions ?? [];
    // SUPER_ADMIN short-circuit.
    if (req.user?.role === 'SUPER_ADMIN') {
      next();
      return;
    }
    const missing = required.filter((p) => !perms.includes(p));
    if (missing.length > 0) {
      fail(res, 403, `Forbidden: missing permission(s) ${missing.join(', ')}`);
      return;
    }
    next();
  };
}
