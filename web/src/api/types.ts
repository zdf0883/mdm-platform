// Shared API type definitions mirroring the backend contract.

export interface Page<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

export interface AuthUser {
  id: number;
  username: string;
  fullName: string;
  email: string;
  role: string;
  permissions: string[];
}

export interface LoginResult {
  token: string;
  user: AuthUser;
}

export interface Profile extends AuthUser {
  department: string;
  phone: string;
  lastLoginAt: string | null;
}

export interface Role {
  id: number;
  name: string;
  description: string;
  isSystem: boolean;
  userCount: number;
  permissions: string[];
}

export interface Permission {
  id: number;
  code: string;
  name: string;
  group: string;
}

export interface User {
  id: number;
  username: string;
  email: string;
  fullName: string;
  department: string;
  phone: string;
  enabled: boolean;
  roleId: number;
  lastLoginAt: string | null;
  createdAt: string;
  role: { id: number; name: string };
}

export type DeviceStatus = 'PENDING' | 'ACTIVE' | 'INACTIVE' | 'LOST' | 'RETIRED';

export interface Device {
  id: number;
  deviceUid: string;
  name: string;
  model: string;
  manufacturer: string;
  osVersion: string;
  appVersion: string;
  imei: string;
  serialNumber: string;
  status: DeviceStatus;
  ownerUserId: number | null;
  lastSeenAt: string | null;
  lastIp: string;
  batteryLevel: number;
  isOnline: boolean;
  online: boolean;
  createdAt: string;
  owner?: { id: number; username: string; fullName: string } | null;
}

export type Severity = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export interface KeywordCategory {
  id: number;
  name: string;
  description: string;
  keywordCount: number;
}

export interface Keyword {
  id: number;
  term: string;
  categoryId: number | null;
  severity: Severity;
  matchType: 'CONTAINS' | 'EXACT' | 'REGEX';
  enabled: boolean;
  description: string;
  version: number;
  category?: { id: number; name: string } | null;
}

export interface KeywordHit {
  id: number;
  keywordId: number | null;
  keywordTerm: string;
  deviceId: number | null;
  deviceUid: string;
  sourceModule: string;
  matchedText: string;
  context: string;
  severity: Severity;
  occurredAt: string;
  acknowledged: boolean;
  device?: { id: number; name: string; deviceUid: string } | null;
}

export interface HitStats {
  total: number;
  unacknowledged: number;
  bySeverity: { severity: Severity; count: number }[];
  byModule: { module: string; count: number }[];
  topKeywords: { term: string; count: number }[];
}

export interface Policy {
  id: number;
  name: string;
  description: string;
  payload: Record<string, unknown>;
  enabled: boolean;
  version: number;
}

export interface Config {
  id: number;
  configKey: string;
  configValue: string;
  description: string;
  category: string;
  enabled: boolean;
  version: number;
}

export interface SystemLog {
  id: number;
  level: string;
  source: string;
  message: string;
  meta: Record<string, unknown>;
  createdAt: string;
}

export interface OperationLog {
  id: number;
  userId: number | null;
  username: string;
  action: string;
  resource: string;
  detail: string;
  ip: string;
  createdAt: string;
}

export interface DeviceLog {
  id: number;
  deviceId: number | null;
  deviceUid: string;
  level: string;
  tag: string;
  message: string;
  occurredAt: string;
}

export interface DashboardStats {
  users: number;
  devices: { total: number; online: number; offline: number };
  keywords: number;
  hits: { total: number; unacknowledged: number };
  devicesByStatus: { status: DeviceStatus; count: number }[];
  recentActivity: {
    id: number;
    username: string;
    action: string;
    resource: string;
    detail: string;
    createdAt: string;
  }[];
}

export interface AppVersion {
  id: number;
  versionName: string;
  versionCode: number;
  downloadUrl: string;
  changelog: string;
  forceUpdate: boolean;
  enabled: boolean;
}
