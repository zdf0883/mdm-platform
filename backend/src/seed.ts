import { PrismaClient, KeywordSeverity } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

const PERMISSIONS: { code: string; name: string; group: string }[] = [
  { code: 'user:read', name: 'View users', group: 'user' },
  { code: 'user:write', name: 'Manage users', group: 'user' },
  { code: 'role:read', name: 'View roles', group: 'role' },
  { code: 'role:write', name: 'Manage roles', group: 'role' },
  { code: 'device:read', name: 'View devices', group: 'device' },
  { code: 'device:write', name: 'Manage devices', group: 'device' },
  { code: 'policy:read', name: 'View policies', group: 'policy' },
  { code: 'policy:write', name: 'Manage policies', group: 'policy' },
  { code: 'config:read', name: 'View configs', group: 'config' },
  { code: 'config:write', name: 'Manage configs', group: 'config' },
  { code: 'keyword:read', name: 'View keywords', group: 'keyword' },
  { code: 'keyword:write', name: 'Manage keywords', group: 'keyword' },
  { code: 'hit:read', name: 'View keyword hits', group: 'keyword' },
  { code: 'hit:write', name: 'Manage keyword hits', group: 'keyword' },
  { code: 'log:read', name: 'View logs', group: 'log' },
  { code: 'dashboard:read', name: 'View dashboard', group: 'dashboard' },
  { code: 'export:read', name: 'Export data', group: 'export' },
];

async function main(): Promise<void> {
  console.log('Seeding database...');

  // Permissions
  for (const p of PERMISSIONS) {
    await prisma.permission.upsert({
      where: { code: p.code },
      create: p,
      update: { name: p.name, group: p.group },
    });
  }
  const allPerms = await prisma.permission.findMany();
  const permByCode = new Map(allPerms.map((p) => [p.code, p.id]));

  // Roles
  const roleDefs: { name: string; description: string; perms: string[] }[] = [
    { name: 'SUPER_ADMIN', description: 'Super administrator with full access', perms: allPerms.map((p) => p.code) },
    { name: 'ADMIN', description: 'Administrator', perms: allPerms.map((p) => p.code) },
    {
      name: 'OPERATOR',
      description: 'Operator with limited management access',
      perms: [
        'user:read', 'role:read', 'device:read', 'device:write', 'policy:read',
        'config:read', 'keyword:read', 'keyword:write', 'hit:read', 'hit:write',
        'log:read', 'dashboard:read', 'export:read',
      ],
    },
    { name: 'DEVICE_USER', description: 'Enterprise device end-user', perms: ['device:read', 'policy:read', 'config:read', 'keyword:read'] },
  ];

  for (const rd of roleDefs) {
    const role = await prisma.role.upsert({
      where: { name: rd.name },
      create: { name: rd.name, description: rd.description, isSystem: true },
      update: { description: rd.description },
    });
    await prisma.rolePermission.deleteMany({ where: { roleId: role.id } });
    await prisma.rolePermission.createMany({
      data: rd.perms
        .map((code) => permByCode.get(code))
        .filter((id): id is number => id !== undefined)
        .map((permissionId) => ({ roleId: role.id, permissionId })),
      skipDuplicates: true,
    });
  }

  const superAdmin = await prisma.role.findUniqueOrThrow({ where: { name: 'SUPER_ADMIN' } });
  const deviceUserRole = await prisma.role.findUniqueOrThrow({ where: { name: 'DEVICE_USER' } });

  // Admin user
  const adminHash = await bcrypt.hash('Admin@123', 10);
  await prisma.user.upsert({
    where: { username: 'admin' },
    create: {
      username: 'admin',
      email: 'admin@company.com',
      fullName: 'System Administrator',
      passwordHash: adminHash,
      roleId: superAdmin.id,
      department: 'IT',
      phone: '13800000000',
      enabled: true,
    },
    update: { passwordHash: adminHash },
  });

  // A demo device user
  const userHash = await bcrypt.hash('User@123', 10);
  await prisma.user.upsert({
    where: { username: 'zhangsan' },
    create: {
      username: 'zhangsan',
      email: 'zhangsan@company.com',
      fullName: '张三',
      passwordHash: userHash,
      roleId: deviceUserRole.id,
      department: 'Sales',
      phone: '13900000000',
      enabled: true,
    },
    update: {},
  });

  // Keyword categories
  const catDefs = [
    { name: 'Compliance', description: 'Regulatory / compliance related terms' },
    { name: 'Security', description: 'Security sensitive terms' },
    { name: 'DataLeak', description: 'Potential data-leak indicators' },
    { name: 'General', description: 'General monitored terms' },
  ];
  for (const c of catDefs) {
    await prisma.keywordCategory.upsert({ where: { name: c.name }, create: c, update: { description: c.description } });
  }
  const cats = await prisma.keywordCategory.findMany();
  const catByName = new Map(cats.map((c) => [c.name, c.id]));

  // Keywords
  const kwDefs: { term: string; cat: string; severity: KeywordSeverity; matchType: string; description: string }[] = [
    { term: 'confidential', cat: 'Compliance', severity: 'HIGH', matchType: 'CONTAINS', description: 'Confidential marker' },
    { term: 'password', cat: 'Security', severity: 'CRITICAL', matchType: 'CONTAINS', description: 'Password leak indicator' },
    { term: 'secret', cat: 'Security', severity: 'HIGH', matchType: 'CONTAINS', description: 'Secret marker' },
    { term: '内部资料', cat: 'DataLeak', severity: 'HIGH', matchType: 'CONTAINS', description: 'Internal document marker' },
    { term: '测试', cat: 'General', severity: 'LOW', matchType: 'CONTAINS', description: 'Test keyword' },
  ];
  for (const k of kwDefs) {
    const categoryId = catByName.get(k.cat) ?? null;
    const existing = await prisma.keyword.findFirst({ where: { term: k.term, categoryId } });
    if (!existing) {
      await prisma.keyword.create({
        data: { term: k.term, categoryId, severity: k.severity, matchType: k.matchType, description: k.description, enabled: true },
      });
    }
  }

  // Configs
  const configDefs = [
    { configKey: 'sync.interval.seconds', configValue: '900', description: 'Client sync interval in seconds', category: 'sync' },
    { configKey: 'log.upload.enabled', configValue: 'true', description: 'Enable client log upload', category: 'log' },
    { configKey: 'heartbeat.seconds', configValue: '60', description: 'Device heartbeat interval', category: 'sync' },
  ];
  for (const c of configDefs) {
    await prisma.config.upsert({ where: { configKey: c.configKey }, create: c, update: { description: c.description } });
  }

  // Policy
  const existingPolicy = await prisma.policy.findFirst({ where: { name: 'Default Security Policy' } });
  if (!existingPolicy) {
    await prisma.policy.create({
      data: {
        name: 'Default Security Policy',
        description: 'Baseline security policy for all enterprise devices',
        payload: {
          require_screen_lock: true,
          min_password_length: 6,
          allow_camera: true,
          allow_usb_debugging: false,
        },
        enabled: true,
      },
    });
  }

  // App version
  await prisma.appVersion.upsert({
    where: { versionCode: 1 },
    create: {
      versionName: '1.0.0',
      versionCode: 1,
      downloadUrl: 'https://mdm.company.com/downloads/mdm-client-1.0.0.apk',
      changelog: 'Initial release',
      forceUpdate: false,
      enabled: true,
    },
    update: {},
  });

  console.log('Seed complete.');
  console.log('  Admin login: admin / Admin@123');
  console.log('  Demo user:   zhangsan / User@123');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
