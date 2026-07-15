# MDM Platform — 企业移动设备管理平台

An enterprise Mobile Device Management (MDM) platform for managing **company-owned, enrolled work devices**. It consists of four modules:

| Module | Tech | Path |
|--------|------|------|
| **Android Client** | Kotlin · Jetpack Compose · MVVM · Hilt · Room · Retrofit | [`android/`](./android) |
| **Backend API** | Node.js · TypeScript · Express · Prisma | [`backend/`](./backend) |
| **Database** | PostgreSQL 16 | [`database/`](./database) |
| **Web Admin** | React · Vite · TypeScript · Ant Design | [`web/`](./web) |

> ⚖️ **Compliance note.** This platform is intended solely for devices that are **owned by the enterprise and enrolled with the informed consent of the user**, under a lawful, disclosed device-management policy. Deploy it only in that context.

---

## Features

### Android Client
Enterprise login · device registration & binding · device status sync (heartbeat) · policy sync · config sync · Room local DB · Retrofit networking · **keyword sync + on-device matching + hit upload** · log upload · settings center · auto update check.

### Web Admin / Backend
Admin login · user management · role & permission (RBAC) management · device management with online status · system logs · operation (audit) logs · dashboard statistics · data export (CSV) · configuration management.

### Keyword Management Module (核心)
- Maintain a keyword library in the backend: add / delete / edit / categorize / enable-disable.
- Android client auto-syncs the enabled keyword configuration.
- The client matches keywords against in-app business data.
- On a hit: records the event, time, and source module locally, then uploads to the backend.
- The web admin supports keyword-hit query, search, statistics, export, and alerting.

---

## Quick start (one command)

Prerequisites: Docker + Docker Compose.

```bash
docker compose up -d --build
```

Then open:

- **Web admin:** http://localhost:8088  (login `admin` / `Admin@123`)
- **API + Swagger docs:** http://localhost:8080/api/docs
- **PostgreSQL:** localhost:5432 (`mdm` / `mdm_password`, db `mdm`)

The API container automatically syncs the schema (`prisma db push`) and seeds initial data (roles, permissions, admin user, sample keywords) on boot.

See [`docs/DEPLOYMENT.md`](./docs/DEPLOYMENT.md) for manual (non-Docker) setup, and [`docs/API.md`](./docs/API.md) for the full API reference.

---

## Local development (without Docker)

### 1. Database
Start a PostgreSQL 16 instance and create the `mdm` database, or run the standalone script:
```bash
psql -U postgres -f database/init.sql
```

### 2. Backend
```bash
cd backend
cp .env.example .env          # edit DATABASE_URL as needed
npm install
npm run prisma:generate
npm run db:push               # create tables from the Prisma schema
npm run seed                  # seed roles/permissions/admin/keywords
npm run dev                   # http://localhost:8080
```

### 3. Web admin
```bash
cd web
npm install
npm run dev                   # http://localhost:5173 (proxies /api → :8080)
```

### 4. Android client
```bash
cd android
# JAVA_HOME must point at a JDK 17+ (Android Studio's JBR works)
./gradlew assembleDebug
# APK at app/build/outputs/apk/debug/app-debug.apk
```
Point the app at your backend in the in-app **Settings → Base URL** (default `http://10.0.2.2:8080` for the Android emulator reaching the host machine). See [`android/README.md`](./android/README.md).

---

## Default accounts

| Username | Password | Role |
|----------|----------|------|
| `admin` | `Admin@123` | SUPER_ADMIN (all permissions) |
| `zhangsan` | `User@123` | DEVICE_USER (device end-user) |

> Change these immediately in any real deployment.

---

## Repository layout

```
mdm-platform/
├── android/            Android Studio project (Kotlin/Compose)
├── backend/            Node/Express/Prisma API
│   ├── src/            source (routes, services, middleware, utils)
│   └── prisma/         Prisma schema
├── web/                React/Vite/AntD admin console
├── database/           init.sql (standalone provisioning)
├── docs/               API.md, DEPLOYMENT.md
├── docker-compose.yml  one-command deployment
└── README.md
```

## Architecture

```
┌────────────────┐        HTTPS/JSON        ┌──────────────────┐
│ Android Client │  ───────────────────────▶│                  │
│ (Compose/MVVM) │  enroll / heartbeat /    │   Backend API    │
│  Room + WM     │  sync / hits / logs      │  (Express/Prisma)│──▶ PostgreSQL
└────────────────┘                          │                  │
┌────────────────┐        HTTPS/JSON        │  JWT + RBAC      │
│   Web Admin    │  ───────────────────────▶│                  │
│  (React/AntD)  │  admin CRUD / stats      └──────────────────┘
└────────────────┘
```

The device client authenticates twice: an **enterprise account** login (`/api/auth/login`, user JWT) and a **device enrollment** (`/api/client/enroll`, device JWT). Admin/web uses the user JWT with permission-scoped endpoints.
