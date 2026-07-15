import { Router } from 'express';
import { z } from 'zod';
import { asyncHandler, authenticate } from '../middleware/auth';
import { ok, fail } from '../utils/http';
import * as authService from '../services/authService';
import { logOperation } from '../utils/audit';

const router = Router();

const loginSchema = z.object({
  username: z.string().min(1),
  password: z.string().min(1),
});

/**
 * @openapi
 * /api/auth/login:
 *   post:
 *     tags: [Auth]
 *     summary: Enterprise account / admin login
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [username, password]
 *             properties:
 *               username: { type: string }
 *               password: { type: string }
 *     responses:
 *       200: { description: Login success with JWT token }
 *       401: { description: Invalid credentials }
 */
router.post(
  '/login',
  asyncHandler(async (req, res) => {
    const { username, password } = loginSchema.parse(req.body);
    const result = await authService.login(username, password);
    if (!result) {
      return fail(res, 401, 'Invalid username or password');
    }
    req.user = {
      sub: result.user.id,
      username: result.user.username,
      role: result.user.role,
      permissions: result.user.permissions,
    };
    await logOperation({ req, action: 'login', resource: 'auth' });
    return ok(res, result, 'login success');
  }),
);

/**
 * @openapi
 * /api/auth/profile:
 *   get:
 *     tags: [Auth]
 *     summary: Get the current authenticated user's profile
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: Profile }
 */
router.get(
  '/profile',
  authenticate,
  asyncHandler(async (req, res) => {
    const profile = await authService.getProfile(req.user!.sub);
    if (!profile) return fail(res, 404, 'User not found');
    return ok(res, profile);
  }),
);

const changePwSchema = z.object({
  oldPassword: z.string().min(1),
  newPassword: z.string().min(6),
});

/**
 * @openapi
 * /api/auth/change-password:
 *   post:
 *     tags: [Auth]
 *     summary: Change the current user's password
 *     security: [{ bearerAuth: [] }]
 */
router.post(
  '/change-password',
  authenticate,
  asyncHandler(async (req, res) => {
    const { oldPassword, newPassword } = changePwSchema.parse(req.body);
    const success = await authService.changePassword(
      req.user!.sub,
      oldPassword,
      newPassword,
    );
    if (!success) return fail(res, 400, 'Old password is incorrect');
    await logOperation({ req, action: 'change-password', resource: 'auth' });
    return ok(res, { changed: true });
  }),
);

export default router;
