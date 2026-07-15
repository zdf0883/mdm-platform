# API Reference — MDM Platform

Base URL: `http://<host>:8080`
All JSON responses use the envelope:

```json
{ "code": 0, "message": "success", "data": <payload> }
```

`code === 0` means success; a non-zero code (or HTTP 4xx/5xx) indicates an error, with a human-readable `message`.

Interactive documentation (Swagger UI): **`/api/docs`** · raw spec: **`/api/openapi.json`**

## Authentication

Two token types, both JWT Bearer:

- **User token** — from `POST /api/auth/login`. Used for all admin/web endpoints. Carries `role` + `permissions`.
- **Device token** — from `POST /api/client/enroll`. Used for all `/api/client/*` endpoints. Carries `role: "DEVICE"` + `deviceUid`.

Send as: `Authorization: Bearer <token>`.

Permissions are enforced per-endpoint (RBAC). `SUPER_ADMIN` bypasses all checks. Permission codes: `user:read/write`, `role:read/write`, `device:read/write`, `policy:read/write`, `config:read/write`, `keyword:read/write`, `hit:read/write`, `log:read`, `dashboard:read`, `export:read`.

---

## Auth

| Method | Path | Perm | Description |
|--------|------|------|-------------|
| POST | `/api/auth/login` | — | Login, returns `{ token, user }` |
| GET | `/api/auth/profile` | auth | Current user profile + permissions |
| POST | `/api/auth/change-password` | auth | `{ oldPassword, newPassword }` |

**Example**
```bash
curl -X POST http://localhost:8080/api/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"username":"admin","password":"Admin@123"}'
```
```json
{ "code":0, "message":"login success", "data":{
  "token":"eyJ...",
  "user":{"id":1,"username":"admin","fullName":"System Administrator",
          "email":"admin@company.com","role":"SUPER_ADMIN","permissions":["user:read", ...]}
}}
```

---

## Users
| Method | Path | Perm |
|--------|------|------|
| GET | `/api/users?page=&pageSize=&q=` | `user:read` |
| GET | `/api/users/:id` | `user:read` |
| POST | `/api/users` | `user:write` |
| PUT | `/api/users/:id` | `user:write` |
| DELETE | `/api/users/:id` | `user:write` |

Create body: `{ username, email, password, fullName?, roleId, department?, phone?, enabled? }`

## Roles & Permissions
| Method | Path | Perm |
|--------|------|------|
| GET | `/api/roles` | `role:read` |
| GET | `/api/roles/permissions/all` | `role:read` |
| POST | `/api/roles` | `role:write` |
| PUT | `/api/roles/:id` | `role:write` |
| DELETE | `/api/roles/:id` | `role:write` |

Create body: `{ name, description?, permissionCodes: string[] }`

## Devices
| Method | Path | Perm |
|--------|------|------|
| GET | `/api/devices?page=&pageSize=&q=&status=` | `device:read` |
| GET | `/api/devices/online-summary` | `device:read` |
| GET | `/api/devices/:id` | `device:read` |
| PUT | `/api/devices/:id` | `device:write` |
| POST | `/api/devices/:id/policies` | `device:write` — `{ policyIds: number[] }` |
| DELETE | `/api/devices/:id` | `device:write` |

Each device row includes a derived `online` boolean (last seen within `DEVICE_OFFLINE_THRESHOLD_SECONDS`).

## Policies
| Method | Path | Perm |
|--------|------|------|
| GET | `/api/policies` | `policy:read` |
| POST | `/api/policies` | `policy:write` — `{ name, description?, payload: object, enabled? }` |
| PUT | `/api/policies/:id` | `policy:write` |
| DELETE | `/api/policies/:id` | `policy:write` |

## Configs
| Method | Path | Perm |
|--------|------|------|
| GET | `/api/configs?category=` | `config:read` |
| POST | `/api/configs` | `config:write` — `{ configKey, configValue, description?, category?, enabled? }` |
| PUT | `/api/configs/:id` | `config:write` |
| DELETE | `/api/configs/:id` | `config:write` |

## Keywords
| Method | Path | Perm |
|--------|------|------|
| GET | `/api/keywords?page=&pageSize=&q=&categoryId=&severity=&enabled=` | `keyword:read` |
| POST | `/api/keywords` | `keyword:write` |
| PUT | `/api/keywords/:id` | `keyword:write` |
| PATCH | `/api/keywords/:id/toggle` | `keyword:write` — enable/disable |
| DELETE | `/api/keywords/:id` | `keyword:write` |
| GET | `/api/keywords/categories` | `keyword:read` |
| POST | `/api/keywords/categories` | `keyword:write` |
| PUT | `/api/keywords/categories/:id` | `keyword:write` |
| DELETE | `/api/keywords/categories/:id` | `keyword:write` |

Keyword body: `{ term, categoryId?, severity: LOW|MEDIUM|HIGH|CRITICAL, matchType: CONTAINS|EXACT|REGEX, enabled?, description? }`. Editing bumps `version` so clients re-sync.

## Keyword Hits
| Method | Path | Perm |
|--------|------|------|
| GET | `/api/hits?page=&pageSize=&q=&severity=&deviceUid=&sourceModule=&acknowledged=&from=&to=` | `hit:read` |
| GET | `/api/hits/stats` | `hit:read` — severity/module/top-keyword aggregates |
| GET | `/api/hits/alerts` | `hit:read` — unacknowledged HIGH/CRITICAL |
| PATCH | `/api/hits/:id/ack` | `hit:write` |
| GET | `/api/hits/export?...` | `export:read` — CSV download |

## Logs
| Method | Path | Perm |
|--------|------|------|
| GET | `/api/logs/system?page=&level=&q=` | `log:read` |
| GET | `/api/logs/operation?page=&q=&action=` | `log:read` |
| GET | `/api/logs/device?page=&level=&deviceUid=` | `log:read` |
| GET | `/api/logs/operation/export` | `export:read` — CSV |

## Dashboard
| Method | Path | Perm |
|--------|------|------|
| GET | `/api/dashboard/stats` | `dashboard:read` |

## App Versions (auto-update)
| Method | Path | Perm |
|--------|------|------|
| GET | `/api/app-versions` | `config:read` |
| POST | `/api/app-versions` | `config:write` — `{ versionName, versionCode, downloadUrl?, changelog?, forceUpdate?, enabled? }` |
| PUT | `/api/app-versions/:id` | `config:write` |
| DELETE | `/api/app-versions/:id` | `config:write` |

---

## Client (device-facing) endpoints

All except `/enroll` require the **device token**.

### `POST /api/client/enroll`
Enroll (or re-enroll) a device; returns a device token.
```json
// request
{ "deviceUid":"abc123", "name":"Pixel", "model":"Pixel 7", "manufacturer":"Google",
  "osVersion":"14", "appVersion":"1.0.0", "imei":"", "serialNumber":"", "ownerUsername":"zhangsan" }
// response.data
{ "token":"eyJ...", "device": { "id":5, "deviceUid":"abc123", "status":"ACTIVE", ... } }
```

### `POST /api/client/bind`  `{ ownerUsername }`
Bind the device to an enterprise user.

### `POST /api/client/heartbeat`  `{ batteryLevel, appVersion?, osVersion? }`
Updates last-seen/online + battery; returns `{ serverTime, status, syncIntervalSeconds }`.

### `GET /api/client/policies` · `GET /api/client/configs` · `GET /api/client/keywords`
Return the enabled policies / configs / keywords for the device to apply.

### `POST /api/client/hits`
Batch-upload keyword-match events.
```json
{ "hits": [
  { "keywordId": 2, "keywordTerm":"password", "sourceModule":"note-editor",
    "matchedText":"my password is...", "context":"", "severity":"CRITICAL",
    "occurredAt":"2026-07-14T08:00:00.000Z" }
]}
```

### `POST /api/client/logs`
Batch-upload client logs: `{ logs: [{ level, tag, message, occurredAt? }] }`.

### `GET /api/client/version?versionCode=N`
Returns `{ hasUpdate, latest: { versionName, versionCode, downloadUrl, changelog, forceUpdate } }`.

---

## Error codes
| HTTP | Meaning |
|------|---------|
| 400 | Validation error / bad request |
| 401 | Missing/invalid/expired token |
| 403 | Authenticated but missing permission |
| 404 | Resource not found |
| 409 | Unique-constraint conflict |
| 429 | Rate-limited (auth endpoints) |
| 500 | Server error |
