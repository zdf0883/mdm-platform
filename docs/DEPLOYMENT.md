# Deployment Guide — MDM Platform

Three deployment paths are documented: **Docker Compose (recommended)**, **manual/local**, and **production notes**.

---

## 1. Docker Compose (one command)

### Prerequisites
- Docker Engine 24+ and Docker Compose v2 (`docker compose`)

### Deploy
```bash
git clone <repo> mdm-platform && cd mdm-platform
docker compose up -d --build
```

This starts three containers:

| Service | Image / build | Host port |
|---------|---------------|-----------|
| `mdm-db` | postgres:16-alpine | 5432 |
| `mdm-api` | ./backend | 8080 |
| `mdm-web` | ./web (nginx) | 8088 |

On first boot the API waits for the DB to be healthy, then:
1. `prisma db push` — creates all tables from the Prisma schema.
2. `node dist/seed.js` — seeds roles, permissions, the `admin` account, sample keywords/categories, default policy, configs, and app version. **Idempotent** (safe to re-run).
3. Starts the HTTP server.

### Verify
```bash
curl http://localhost:8080/health
# {"code":0,"message":"success","data":{"status":"up","time":"..."}}
```
Open http://localhost:8088 and log in with `admin` / `Admin@123`.

### Configuration (environment variables on the `api` service)
| Var | Default | Meaning |
|-----|---------|---------|
| `DATABASE_URL` | `postgresql://mdm:mdm_password@db:5432/mdm?schema=public` | Postgres DSN |
| `PORT` | `8080` | API port |
| `JWT_SECRET` | *(change me)* | JWT signing secret |
| `JWT_EXPIRES_IN` | `12h` | Token lifetime |
| `CORS_ORIGIN` | `*` | Allowed web origin(s), comma-separated |
| `DEVICE_OFFLINE_THRESHOLD_SECONDS` | `180` | Grace period before a device is "offline" |

> **Before production:** change `JWT_SECRET` and the Postgres credentials in `docker-compose.yml`, and set `CORS_ORIGIN` to your web admin's real origin.

### Logs / lifecycle
```bash
docker compose logs -f api          # follow API logs
docker compose ps                   # status
docker compose down                 # stop (keeps volume)
docker compose down -v              # stop + wipe DB volume
```

---

## 2. Manual / local setup

### 2.1 PostgreSQL
Install PostgreSQL 16 and create the database + user:
```sql
CREATE USER mdm WITH PASSWORD 'mdm_password';
CREATE DATABASE mdm OWNER mdm;
```
Then either let Prisma create tables (recommended), **or** run the standalone script:
```bash
psql "postgresql://mdm:mdm_password@localhost:5432/mdm" -f database/init.sql
```
`database/init.sql` creates every table, enum, index, and seeds baseline rows. (If you use it, you can skip `prisma db push` — but note the admin password hash is regenerated correctly only by the backend seed, so still run `npm run seed`.)

### 2.2 Backend
Requires Node.js 20+.
```bash
cd backend
cp .env.example .env
# edit DATABASE_URL, JWT_SECRET
npm install
npm run prisma:generate
npm run db:push      # sync schema (skip if you used init.sql AND want to keep it)
npm run seed         # idempotent seed (creates admin/Admin@123)
npm run dev          # dev with reload  → http://localhost:8080
# or for production:
npm run build && npm start
```

### 2.3 Web admin
Requires Node.js 20+.
```bash
cd web
npm install
# Development (proxies /api to localhost:8080):
npm run dev          # http://localhost:5173
# Production build:
npm run build        # outputs to web/dist  (serve via any static server / nginx)
```
For a standalone production web server, set the API base at build time:
```bash
VITE_API_BASE="https://api.yourcompany.com" npm run build
```
(If unset, the app calls same-origin `/api`, which nginx proxies — see `web/nginx.conf`.)

### 2.4 Android client
Requires JDK 17+ (Android Studio's bundled JBR works) and the Android SDK.
```bash
cd android
export JAVA_HOME="/path/to/jdk-17+"     # e.g. Android Studio JBR
export ANDROID_HOME="/path/to/Android/sdk"
./gradlew assembleDebug
# APK: app/build/outputs/apk/debug/app-debug.apk
```
Install on a device/emulator:
```bash
adb install -r app/build/outputs/apk/debug/app-debug.apk
```
Set the backend URL in the app under **Settings → Base URL**:
- Emulator → host machine: `http://10.0.2.2:8080`
- Physical device on LAN: `http://<your-computer-ip>:8080`

See `android/README.md` for the full build/run instructions and version matrix.

---

## 3. Production hardening checklist

- [ ] Replace `JWT_SECRET` with a long random value; rotate periodically.
- [ ] Change DB credentials; do not expose port 5432 publicly.
- [ ] Put the API + web behind TLS (reverse proxy / load balancer). Update the Android Base URL to `https://`.
- [ ] Restrict `CORS_ORIGIN` to the web admin origin.
- [ ] Change the default `admin` password on first login.
- [ ] Configure a real APK host for `app_versions.download_url` (auto-update).
- [ ] Back up the PostgreSQL volume (`mdm_pgdata`) regularly.
- [ ] Consider migrating from `prisma db push` to versioned migrations (`prisma migrate`) for change control.
- [ ] Ensure device enrollment + monitoring is disclosed to users and lawful in your jurisdiction.

---

## Troubleshooting

| Symptom | Fix |
|---------|-----|
| API can't reach DB | Ensure `db` is healthy: `docker compose ps`; check `DATABASE_URL` host is `db` (compose) or `localhost` (local). |
| Web login fails with CORS error | Set `CORS_ORIGIN` to the web origin, or use the nginx proxy path. |
| Android "cleartext not permitted" | Dev build allows cleartext; for prod use HTTPS. |
| Android can't reach backend from emulator | Use `10.0.2.2`, not `localhost`. |
| `prisma db push` fails | Verify the DB exists and the user has privileges. |
