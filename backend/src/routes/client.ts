import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../prisma';
import { asyncHandler } from '../middleware/auth';
import { ok, fail, serialize } from '../utils/http';
import { signToken, verifyToken } from '../utils/jwt';
import { Request, Response, NextFunction } from 'express';
import { env } from '../env';

// =====================================================================
// Client (device) facing API. Used by the Android MDM client.
// Auth model:
//   - POST /enroll : open endpoint, exchanges an enrollment token +
//     device info for a device-scoped JWT (role DEVICE).
//   - All other endpoints require that device JWT via Bearer header.
// =====================================================================

const router = Router();

interface DeviceJwt {
  sub: number;
  username: string;
  role: string;
  permissions: string[];
  deviceUid: string;
}

// Middleware: authenticate a device token and load the device.
function authenticateDevice(req: Request, res: Response, next: NextFunction): void {
  const header = req.headers.authorization ?? '';
  const [scheme, token] = header.split(' ');
  if (scheme !== 'Bearer' || !token) {
    fail(res, 401, 'Missing device token');
    return;
  }
  try {
    const payload = verifyToken(token) as unknown as DeviceJwt;
    if (payload.role !== 'DEVICE' || !payload.deviceUid) {
      fail(res, 401, 'Not a device token');
      return;
    }
    (req as Request & { device?: DeviceJwt }).device = payload;
    next();
  } catch {
    fail(res, 401, 'Invalid or expired device token');
  }
}

function getDevice(req: Request): DeviceJwt {
  return (req as Request & { device?: DeviceJwt }).device!;
}

// ---------- Enrollment ----------
const enrollSchema = z.object({
  deviceUid: z.string().min(1).max(128),
  enrollmentToken: z.string().optional().default(''),
  name: z.string().max(128).optional().default(''),
  model: z.string().max(128).optional().default(''),
  manufacturer: z.string().max(128).optional().default(''),
  osVersion: z.string().max(64).optional().default(''),
  appVersion: z.string().max(64).optional().default(''),
  imei: z.string().max(64).optional().default(''),
  serialNumber: z.string().max(128).optional().default(''),
  ownerUsername: z.string().max(64).optional(),
});

/**
 * @openapi
 * /api/client/enroll:
 *   post:
 *     tags: [Client]
 *     summary: Register/enroll a device and obtain a device token
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [deviceUid]
 *             properties:
 *               deviceUid: { type: string }
 *               model: { type: string }
 *               manufacturer: { type: string }
 *     responses:
 *       200: { description: Device token + device record }
 */
router.post(
  '/enroll',
  asyncHandler(async (req, res) => {
    const data = enrollSchema.parse(req.body);

    // Resolve optional owner by username.
    let ownerUserId: number | null = null;
    if (data.ownerUsername) {
      const owner = await prisma.user.findUnique({ where: { username: data.ownerUsername } });
      ownerUserId = owner?.id ?? null;
    }

    const device = await prisma.device.upsert({
      where: { deviceUid: data.deviceUid },
      create: {
        deviceUid: data.deviceUid,
        name: data.name || data.model || data.deviceUid,
        model: data.model,
        manufacturer: data.manufacturer,
        osVersion: data.osVersion,
        appVersion: data.appVersion,
        imei: data.imei,
        serialNumber: data.serialNumber,
        status: 'ACTIVE',
        ownerUserId,
        lastSeenAt: new Date(),
        isOnline: true,
      },
      update: {
        model: data.model,
        manufacturer: data.manufacturer,
        osVersion: data.osVersion,
        appVersion: data.appVersion,
        imei: data.imei,
        serialNumber: data.serialNumber,
        status: 'ACTIVE',
        lastSeenAt: new Date(),
        isOnline: true,
        ...(ownerUserId ? { ownerUserId } : {}),
      },
    });

    const token = signToken({
      sub: device.id,
      username: `device:${device.deviceUid}`,
      role: 'DEVICE',
      permissions: [],
      // deviceUid carried as an extra claim
      ...( { deviceUid: device.deviceUid } as object ),
    });

    return ok(res, serialize({ token, device }), 'enrolled');
  }),
);

// ---------- Bind device to an owner ----------
const bindSchema = z.object({ ownerUsername: z.string().min(1) });

router.post(
  '/bind',
  authenticateDevice,
  asyncHandler(async (req, res) => {
    const dev = getDevice(req);
    const { ownerUsername } = bindSchema.parse(req.body);
    const owner = await prisma.user.findUnique({ where: { username: ownerUsername } });
    if (!owner) return fail(res, 404, 'Owner user not found');
    const device = await prisma.device.update({
      where: { deviceUid: dev.deviceUid },
      data: { ownerUserId: owner.id },
    });
    return ok(res, serialize(device), 'bound');
  }),
);

// ---------- Heartbeat / status sync ----------
const heartbeatSchema = z.object({
  batteryLevel: z.number().int().min(0).max(100).optional().default(0),
  appVersion: z.string().max(64).optional(),
  osVersion: z.string().max(64).optional(),
});

router.post(
  '/heartbeat',
  authenticateDevice,
  asyncHandler(async (req, res) => {
    const dev = getDevice(req);
    const data = heartbeatSchema.parse(req.body);
    const device = await prisma.device.update({
      where: { deviceUid: dev.deviceUid },
      data: {
        lastSeenAt: new Date(),
        isOnline: true,
        lastIp: req.ip ?? '',
        batteryLevel: data.batteryLevel,
        ...(data.appVersion ? { appVersion: data.appVersion } : {}),
        ...(data.osVersion ? { osVersion: data.osVersion } : {}),
      },
    });
    return ok(res, serialize({
      serverTime: new Date().toISOString(),
      status: device.status,
      syncIntervalSeconds: env.deviceOfflineThresholdSeconds,
    }));
  }),
);

// ---------- Policy sync ----------
router.get(
  '/policies',
  authenticateDevice,
  asyncHandler(async (req, res) => {
    const dev = getDevice(req);
    const device = await prisma.device.findUnique({
      where: { deviceUid: dev.deviceUid },
      include: { devicePolicies: { include: { policy: true } } },
    });
    const assigned = (device?.devicePolicies ?? [])
      .map((dp) => dp.policy)
      .filter((p) => p.enabled);
    // Fall back to all globally-enabled policies if none specifically assigned.
    const policies = assigned.length
      ? assigned
      : await prisma.policy.findMany({ where: { enabled: true } });
    return ok(res, serialize(policies));
  }),
);

// ---------- Config sync ----------
router.get(
  '/configs',
  authenticateDevice,
  asyncHandler(async (_req, res) => {
    const configs = await prisma.config.findMany({ where: { enabled: true } });
    return ok(res, serialize(configs));
  }),
);

// ---------- Keyword sync ----------
router.get(
  '/keywords',
  authenticateDevice,
  asyncHandler(async (_req, res) => {
    const keywords = await prisma.keyword.findMany({
      where: { enabled: true },
      include: { category: { select: { name: true } } },
    });
    return ok(res, serialize(keywords));
  }),
);

// ---------- Keyword hit upload (batch) ----------
const hitSchema = z.object({
  hits: z.array(
    z.object({
      keywordId: z.number().int().positive().nullable().optional(),
      keywordTerm: z.string().min(1).max(255),
      sourceModule: z.string().max(128).optional().default(''),
      matchedText: z.string().optional().default(''),
      context: z.string().optional().default(''),
      severity: z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']).optional().default('MEDIUM'),
      occurredAt: z.string().datetime().optional(),
    }),
  ),
});

router.post(
  '/hits',
  authenticateDevice,
  asyncHandler(async (req, res) => {
    const dev = getDevice(req);
    const { hits } = hitSchema.parse(req.body);
    if (hits.length === 0) return ok(res, { inserted: 0 });

    const device = await prisma.device.findUnique({ where: { deviceUid: dev.deviceUid } });
    const result = await prisma.keywordHit.createMany({
      data: hits.map((h) => ({
        keywordId: h.keywordId ?? null,
        keywordTerm: h.keywordTerm,
        deviceId: device?.id ?? null,
        deviceUid: dev.deviceUid,
        sourceModule: h.sourceModule,
        matchedText: h.matchedText,
        context: h.context,
        severity: h.severity,
        occurredAt: h.occurredAt ? new Date(h.occurredAt) : new Date(),
      })),
    });
    return ok(res, { inserted: result.count });
  }),
);

// ---------- Log upload (batch) ----------
const logSchema = z.object({
  logs: z.array(
    z.object({
      level: z.enum(['DEBUG', 'INFO', 'WARN', 'ERROR']).optional().default('INFO'),
      tag: z.string().max(128).optional().default(''),
      message: z.string().default(''),
      occurredAt: z.string().datetime().optional(),
    }),
  ),
});

router.post(
  '/logs',
  authenticateDevice,
  asyncHandler(async (req, res) => {
    const dev = getDevice(req);
    const { logs } = logSchema.parse(req.body);
    if (logs.length === 0) return ok(res, { inserted: 0 });
    const device = await prisma.device.findUnique({ where: { deviceUid: dev.deviceUid } });
    const result = await prisma.deviceLog.createMany({
      data: logs.map((l) => ({
        deviceId: device?.id ?? null,
        deviceUid: dev.deviceUid,
        level: l.level,
        tag: l.tag,
        message: l.message,
        occurredAt: l.occurredAt ? new Date(l.occurredAt) : new Date(),
      })),
    });
    return ok(res, { inserted: result.count });
  }),
);

// ---------- Update check ----------
router.get(
  '/version',
  authenticateDevice,
  asyncHandler(async (req, res) => {
    const currentCode = Number(req.query.versionCode ?? 0);
    const latest = await prisma.appVersion.findFirst({
      where: { enabled: true },
      orderBy: { versionCode: 'desc' },
    });
    if (!latest) return ok(res, { hasUpdate: false });
    return ok(res, {
      hasUpdate: latest.versionCode > currentCode,
      latest: {
        versionName: latest.versionName,
        versionCode: latest.versionCode,
        downloadUrl: latest.downloadUrl,
        changelog: latest.changelog,
        forceUpdate: latest.forceUpdate,
      },
    });
  }),
);

export default router;
