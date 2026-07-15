# ---- Backend Dockerfile (multi-stage) ----
# NOTE: Prisma's query/schema engines require OpenSSL. The node:*-alpine images
# do not ship libssl by default, which makes the engine emit a non-JSON error
# ("Error loading shared library ...") and breaks `prisma db push`. We install
# openssl in every stage that runs a Prisma engine and pin the Alpine binary
# target in prisma/schema.prisma (binaryTargets = ["native","linux-musl-openssl-3.0.x"]).
FROM node:20-alpine AS builder
WORKDIR /app
RUN apk add --no-cache openssl
COPY package.json package-lock.json* ./
RUN npm install
COPY prisma ./prisma
RUN npx prisma generate
COPY tsconfig.json ./
COPY src ./src
RUN npm run build

FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
RUN apk add --no-cache openssl
COPY package.json package-lock.json* ./
RUN npm install --omit=dev
COPY prisma ./prisma
RUN npx prisma generate
COPY --from=builder /app/dist ./dist
EXPOSE 8080
# On boot: sync schema (db push), seed idempotently, then start the server.
CMD ["sh", "-c", "npx prisma db push --accept-data-loss && node dist/seed.js && node dist/index.js"]
