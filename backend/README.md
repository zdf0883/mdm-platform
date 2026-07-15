# MDM Backend API

Node.js + TypeScript + Express + Prisma (PostgreSQL) API for the MDM platform.

## Scripts
| Command | Description |
|---------|-------------|
| `npm run dev` | Dev server with hot reload (ts-node-dev) |
| `npm run build` | Compile TypeScript to `dist/` |
| `npm start` | Run compiled server (`dist/index.js`) |
| `npm run prisma:generate` | Generate the Prisma client |
| `npm run db:push` | Sync the schema to the database |
| `npm run seed` | Seed baseline data (dev, ts-node) |
| `npm run seed:prod` | Seed baseline data (compiled) |

## Setup
```bash
cp .env.example .env      # set DATABASE_URL + JWT_SECRET
npm install
npm run prisma:generate
npm run db:push
npm run seed
npm run dev
```

Server: `http://localhost:8080` · Docs: `http://localhost:8080/api/docs` · Health: `/health`.

## Structure
```
src/
├── index.ts            entry (server + graceful shutdown + offline sweeper)
├── app.ts              express app wiring (middleware + routes)
├── env.ts              env config
├── prisma.ts           shared Prisma client
├── openapi.ts          OpenAPI 3 spec (served at /api/docs)
├── seed.ts             idempotent DB seed
├── middleware/         auth (JWT + RBAC), error handling
├── services/           auth, keyword matching
├── routes/             auth, users, roles, devices, policies, configs,
│                       keywords, hits, logs, dashboard, appVersions, client
└── utils/              http envelope, jwt, csv, audit
prisma/
└── schema.prisma       data model (source of truth for the ORM)
```

## Auth model
- **User JWT** (`/api/auth/login`) — admin/web endpoints, permission-scoped (RBAC).
- **Device JWT** (`/api/client/enroll`) — device-facing `/api/client/*` endpoints.

Default admin: `admin` / `Admin@123` (created by the seed).

See [`../docs/API.md`](../docs/API.md) for the full endpoint reference.
