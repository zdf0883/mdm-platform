// Hand-authored OpenAPI 3.0 specification served at /api/docs.
// Kept in sync with the routes by convention.

export const openapiSpec = {
  openapi: '3.0.3',
  info: {
    title: 'MDM Platform API',
    version: '1.0.0',
    description:
      'Enterprise Mobile Device Management platform API. Covers admin/web management endpoints and device-client endpoints.',
  },
  servers: [{ url: '/', description: 'Current host' }],
  components: {
    securitySchemes: {
      bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
    },
    schemas: {
      ApiResponse: {
        type: 'object',
        properties: {
          code: { type: 'integer', example: 0 },
          message: { type: 'string', example: 'success' },
          data: { type: 'object', nullable: true },
        },
      },
      LoginRequest: {
        type: 'object',
        required: ['username', 'password'],
        properties: {
          username: { type: 'string', example: 'admin' },
          password: { type: 'string', example: 'Admin@123' },
        },
      },
    },
  },
  security: [{ bearerAuth: [] }],
  tags: [
    { name: 'Auth' },
    { name: 'Users' },
    { name: 'Roles' },
    { name: 'Devices' },
    { name: 'Policies' },
    { name: 'Configs' },
    { name: 'Keywords' },
    { name: 'KeywordHits' },
    { name: 'Logs' },
    { name: 'Dashboard' },
    { name: 'AppVersions' },
    { name: 'Client' },
  ],
  paths: {
    '/api/auth/login': {
      post: {
        tags: ['Auth'],
        summary: 'Login and obtain a JWT',
        security: [],
        requestBody: {
          required: true,
          content: {
            'application/json': { schema: { $ref: '#/components/schemas/LoginRequest' } },
          },
        },
        responses: { '200': { description: 'JWT + user profile' }, '401': { description: 'Invalid credentials' } },
      },
    },
    '/api/auth/profile': {
      get: { tags: ['Auth'], summary: 'Current user profile', responses: { '200': { description: 'Profile' } } },
    },
    '/api/auth/change-password': {
      post: { tags: ['Auth'], summary: 'Change password', responses: { '200': { description: 'OK' } } },
    },
    '/api/users': {
      get: { tags: ['Users'], summary: 'List users', responses: { '200': { description: 'Paged users' } } },
      post: { tags: ['Users'], summary: 'Create user', responses: { '201': { description: 'Created' } } },
    },
    '/api/users/{id}': {
      get: { tags: ['Users'], summary: 'Get user', responses: { '200': { description: 'User' } } },
      put: { tags: ['Users'], summary: 'Update user', responses: { '200': { description: 'Updated' } } },
      delete: { tags: ['Users'], summary: 'Delete user', responses: { '200': { description: 'Deleted' } } },
    },
    '/api/roles': {
      get: { tags: ['Roles'], summary: 'List roles', responses: { '200': { description: 'Roles' } } },
      post: { tags: ['Roles'], summary: 'Create role', responses: { '201': { description: 'Created' } } },
    },
    '/api/roles/permissions/all': {
      get: { tags: ['Roles'], summary: 'List all permissions', responses: { '200': { description: 'Permissions' } } },
    },
    '/api/roles/{id}': {
      put: { tags: ['Roles'], summary: 'Update role', responses: { '200': { description: 'Updated' } } },
      delete: { tags: ['Roles'], summary: 'Delete role', responses: { '200': { description: 'Deleted' } } },
    },
    '/api/devices': {
      get: { tags: ['Devices'], summary: 'List devices', responses: { '200': { description: 'Paged devices' } } },
    },
    '/api/devices/online-summary': {
      get: { tags: ['Devices'], summary: 'Online/offline counts', responses: { '200': { description: 'Summary' } } },
    },
    '/api/devices/{id}': {
      get: { tags: ['Devices'], summary: 'Get device', responses: { '200': { description: 'Device' } } },
      put: { tags: ['Devices'], summary: 'Update device', responses: { '200': { description: 'Updated' } } },
      delete: { tags: ['Devices'], summary: 'Delete device', responses: { '200': { description: 'Deleted' } } },
    },
    '/api/devices/{id}/policies': {
      post: { tags: ['Devices'], summary: 'Assign policies', responses: { '200': { description: 'Assigned' } } },
    },
    '/api/policies': {
      get: { tags: ['Policies'], summary: 'List policies', responses: { '200': { description: 'Policies' } } },
      post: { tags: ['Policies'], summary: 'Create policy', responses: { '201': { description: 'Created' } } },
    },
    '/api/configs': {
      get: { tags: ['Configs'], summary: 'List configs', responses: { '200': { description: 'Configs' } } },
      post: { tags: ['Configs'], summary: 'Create config', responses: { '201': { description: 'Created' } } },
    },
    '/api/keywords': {
      get: { tags: ['Keywords'], summary: 'List keywords', responses: { '200': { description: 'Paged keywords' } } },
      post: { tags: ['Keywords'], summary: 'Create keyword', responses: { '201': { description: 'Created' } } },
    },
    '/api/keywords/categories': {
      get: { tags: ['Keywords'], summary: 'List categories', responses: { '200': { description: 'Categories' } } },
      post: { tags: ['Keywords'], summary: 'Create category', responses: { '201': { description: 'Created' } } },
    },
    '/api/keywords/{id}': {
      put: { tags: ['Keywords'], summary: 'Update keyword', responses: { '200': { description: 'Updated' } } },
      delete: { tags: ['Keywords'], summary: 'Delete keyword', responses: { '200': { description: 'Deleted' } } },
    },
    '/api/keywords/{id}/toggle': {
      patch: { tags: ['Keywords'], summary: 'Enable/disable keyword', responses: { '200': { description: 'Toggled' } } },
    },
    '/api/hits': {
      get: { tags: ['KeywordHits'], summary: 'Query keyword hits', responses: { '200': { description: 'Paged hits' } } },
    },
    '/api/hits/stats': {
      get: { tags: ['KeywordHits'], summary: 'Hit statistics', responses: { '200': { description: 'Stats' } } },
    },
    '/api/hits/alerts': {
      get: { tags: ['KeywordHits'], summary: 'Unacknowledged high/critical alerts', responses: { '200': { description: 'Alerts' } } },
    },
    '/api/hits/export': {
      get: { tags: ['KeywordHits'], summary: 'Export hits as CSV', responses: { '200': { description: 'CSV' } } },
    },
    '/api/hits/{id}/ack': {
      patch: { tags: ['KeywordHits'], summary: 'Acknowledge a hit', responses: { '200': { description: 'Acknowledged' } } },
    },
    '/api/logs/system': {
      get: { tags: ['Logs'], summary: 'System logs', responses: { '200': { description: 'Paged logs' } } },
    },
    '/api/logs/operation': {
      get: { tags: ['Logs'], summary: 'Operation (audit) logs', responses: { '200': { description: 'Paged logs' } } },
    },
    '/api/logs/device': {
      get: { tags: ['Logs'], summary: 'Device logs', responses: { '200': { description: 'Paged logs' } } },
    },
    '/api/dashboard/stats': {
      get: { tags: ['Dashboard'], summary: 'Dashboard statistics', responses: { '200': { description: 'Stats' } } },
    },
    '/api/app-versions': {
      get: { tags: ['AppVersions'], summary: 'List app versions', responses: { '200': { description: 'Versions' } } },
      post: { tags: ['AppVersions'], summary: 'Create app version', responses: { '201': { description: 'Created' } } },
    },
    '/api/client/enroll': {
      post: { tags: ['Client'], summary: 'Enroll a device, obtain device token', security: [], responses: { '200': { description: 'Token + device' } } },
    },
    '/api/client/bind': {
      post: { tags: ['Client'], summary: 'Bind device to owner', responses: { '200': { description: 'Bound' } } },
    },
    '/api/client/heartbeat': {
      post: { tags: ['Client'], summary: 'Device heartbeat / status sync', responses: { '200': { description: 'OK' } } },
    },
    '/api/client/policies': {
      get: { tags: ['Client'], summary: 'Sync policies', responses: { '200': { description: 'Policies' } } },
    },
    '/api/client/configs': {
      get: { tags: ['Client'], summary: 'Sync configs', responses: { '200': { description: 'Configs' } } },
    },
    '/api/client/keywords': {
      get: { tags: ['Client'], summary: 'Sync keywords', responses: { '200': { description: 'Keywords' } } },
    },
    '/api/client/hits': {
      post: { tags: ['Client'], summary: 'Upload keyword hits', responses: { '200': { description: 'Inserted count' } } },
    },
    '/api/client/logs': {
      post: { tags: ['Client'], summary: 'Upload device logs', responses: { '200': { description: 'Inserted count' } } },
    },
    '/api/client/version': {
      get: { tags: ['Client'], summary: 'Check for app update', responses: { '200': { description: 'Update info' } } },
    },
  },
};
