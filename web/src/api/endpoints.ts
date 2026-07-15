import { get, post, put, patch, del, download } from './http';
import {
  Page, LoginResult, Profile, Role, Permission, User, Device, Keyword,
  KeywordCategory, KeywordHit, HitStats, Policy, Config, SystemLog,
  OperationLog, DeviceLog, DashboardStats, AppVersion,
} from './types';

// ---- Auth ----
export const authApi = {
  login: (username: string, password: string) =>
    post<LoginResult>('/api/auth/login', { username, password }),
  profile: () => get<Profile>('/api/auth/profile'),
  changePassword: (oldPassword: string, newPassword: string) =>
    post('/api/auth/change-password', { oldPassword, newPassword }),
};

// ---- Users ----
export const userApi = {
  list: (params: Record<string, unknown>) => get<Page<User>>('/api/users', params),
  get: (id: number) => get<User>(`/api/users/${id}`),
  create: (data: Record<string, unknown>) => post<User>('/api/users', data),
  update: (id: number, data: Record<string, unknown>) => put<User>(`/api/users/${id}`, data),
  remove: (id: number) => del(`/api/users/${id}`),
};

// ---- Roles / permissions ----
export const roleApi = {
  list: () => get<Role[]>('/api/roles'),
  permissions: () => get<Permission[]>('/api/roles/permissions/all'),
  create: (data: Record<string, unknown>) => post<Role>('/api/roles', data),
  update: (id: number, data: Record<string, unknown>) => put(`/api/roles/${id}`, data),
  remove: (id: number) => del(`/api/roles/${id}`),
};

// ---- Devices ----
export const deviceApi = {
  list: (params: Record<string, unknown>) => get<Page<Device>>('/api/devices', params),
  get: (id: number) => get<Device>(`/api/devices/${id}`),
  update: (id: number, data: Record<string, unknown>) => put<Device>(`/api/devices/${id}`, data),
  remove: (id: number) => del(`/api/devices/${id}`),
  assignPolicies: (id: number, policyIds: number[]) =>
    post(`/api/devices/${id}/policies`, { policyIds }),
  onlineSummary: () => get<{ total: number; online: number; offline: number }>('/api/devices/online-summary'),
};

// ---- Keywords ----
export const keywordApi = {
  list: (params: Record<string, unknown>) => get<Page<Keyword>>('/api/keywords', params),
  create: (data: Record<string, unknown>) => post<Keyword>('/api/keywords', data),
  update: (id: number, data: Record<string, unknown>) => put<Keyword>(`/api/keywords/${id}`, data),
  toggle: (id: number) => patch<Keyword>(`/api/keywords/${id}/toggle`),
  remove: (id: number) => del(`/api/keywords/${id}`),
  categories: () => get<KeywordCategory[]>('/api/keywords/categories'),
  createCategory: (data: Record<string, unknown>) => post<KeywordCategory>('/api/keywords/categories', data),
  updateCategory: (id: number, data: Record<string, unknown>) => put(`/api/keywords/categories/${id}`, data),
  removeCategory: (id: number) => del(`/api/keywords/categories/${id}`),
};

// ---- Keyword hits ----
export const hitApi = {
  list: (params: Record<string, unknown>) => get<Page<KeywordHit>>('/api/hits', params),
  stats: () => get<HitStats>('/api/hits/stats'),
  alerts: (params: Record<string, unknown>) => get<Page<KeywordHit>>('/api/hits/alerts', params),
  ack: (id: number) => patch(`/api/hits/${id}/ack`),
  export: (params: Record<string, unknown>) => download('/api/hits/export', params, 'keyword-hits.csv'),
};

// ---- Policies ----
export const policyApi = {
  list: () => get<Policy[]>('/api/policies'),
  create: (data: Record<string, unknown>) => post<Policy>('/api/policies', data),
  update: (id: number, data: Record<string, unknown>) => put<Policy>(`/api/policies/${id}`, data),
  remove: (id: number) => del(`/api/policies/${id}`),
};

// ---- Configs ----
export const configApi = {
  list: (params?: Record<string, unknown>) => get<Config[]>('/api/configs', params),
  create: (data: Record<string, unknown>) => post<Config>('/api/configs', data),
  update: (id: number, data: Record<string, unknown>) => put<Config>(`/api/configs/${id}`, data),
  remove: (id: number) => del(`/api/configs/${id}`),
};

// ---- Logs ----
export const logApi = {
  system: (params: Record<string, unknown>) => get<Page<SystemLog>>('/api/logs/system', params),
  operation: (params: Record<string, unknown>) => get<Page<OperationLog>>('/api/logs/operation', params),
  device: (params: Record<string, unknown>) => get<Page<DeviceLog>>('/api/logs/device', params),
  exportOperation: () => download('/api/logs/operation/export', {}, 'operation-logs.csv'),
};

// ---- Dashboard ----
export const dashboardApi = {
  stats: () => get<DashboardStats>('/api/dashboard/stats'),
};

// ---- App versions ----
export const appVersionApi = {
  list: () => get<AppVersion[]>('/api/app-versions'),
  create: (data: Record<string, unknown>) => post<AppVersion>('/api/app-versions', data),
  update: (id: number, data: Record<string, unknown>) => put<AppVersion>(`/api/app-versions/${id}`, data),
  remove: (id: number) => del(`/api/app-versions/${id}`),
};
