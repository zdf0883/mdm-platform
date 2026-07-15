-- =====================================================================
-- MDM Platform - PostgreSQL initialization script
-- Enterprise Mobile Device Management
-- =====================================================================
-- This script is idempotent-ish: it drops and recreates the schema.
-- For production, prefer Prisma migrations (see backend/prisma).
-- =====================================================================

-- Ensure a clean UTF-8 environment
SET client_encoding = 'UTF8';

-- ---------------------------------------------------------------------
-- Extensions
-- ---------------------------------------------------------------------
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ---------------------------------------------------------------------
-- Enum types
-- ---------------------------------------------------------------------
DO $$ BEGIN
    CREATE TYPE device_status AS ENUM ('PENDING', 'ACTIVE', 'INACTIVE', 'LOST', 'RETIRED');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
    CREATE TYPE keyword_severity AS ENUM ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
    CREATE TYPE log_level AS ENUM ('DEBUG', 'INFO', 'WARN', 'ERROR');
EXCEPTION WHEN duplicate_object THEN null; END $$;

-- ---------------------------------------------------------------------
-- Roles
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS roles (
    id           SERIAL PRIMARY KEY,
    name         VARCHAR(64)  NOT NULL UNIQUE,
    description  VARCHAR(255) NOT NULL DEFAULT '',
    is_system    BOOLEAN      NOT NULL DEFAULT FALSE,
    created_at   TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at   TIMESTAMPTZ  NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------
-- Permissions
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS permissions (
    id           SERIAL PRIMARY KEY,
    code         VARCHAR(128) NOT NULL UNIQUE, -- e.g. user:read, device:write
    name         VARCHAR(128) NOT NULL,
    "group"      VARCHAR(64)  NOT NULL DEFAULT 'general',
    created_at   TIMESTAMPTZ  NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------
-- Role <-> Permission join
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS role_permissions (
    role_id       INTEGER NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
    permission_id INTEGER NOT NULL REFERENCES permissions(id) ON DELETE CASCADE,
    PRIMARY KEY (role_id, permission_id)
);

-- ---------------------------------------------------------------------
-- Users (both admins and enterprise device users)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
    id            SERIAL PRIMARY KEY,
    username      VARCHAR(64)  NOT NULL UNIQUE,
    email         VARCHAR(128) NOT NULL UNIQUE,
    full_name     VARCHAR(128) NOT NULL DEFAULT '',
    password_hash VARCHAR(255) NOT NULL,
    role_id       INTEGER      NOT NULL REFERENCES roles(id),
    department    VARCHAR(128) NOT NULL DEFAULT '',
    phone         VARCHAR(32)  NOT NULL DEFAULT '',
    enabled       BOOLEAN      NOT NULL DEFAULT TRUE,
    last_login_at TIMESTAMPTZ,
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at    TIMESTAMPTZ  NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_users_role ON users(role_id);

-- ---------------------------------------------------------------------
-- Devices
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS devices (
    id             SERIAL PRIMARY KEY,
    device_uid     VARCHAR(128) NOT NULL UNIQUE,  -- hardware/enrollment id
    name           VARCHAR(128) NOT NULL DEFAULT '',
    model          VARCHAR(128) NOT NULL DEFAULT '',
    manufacturer   VARCHAR(128) NOT NULL DEFAULT '',
    os_version     VARCHAR(64)  NOT NULL DEFAULT '',
    app_version    VARCHAR(64)  NOT NULL DEFAULT '',
    imei           VARCHAR(64)  NOT NULL DEFAULT '',
    serial_number  VARCHAR(128) NOT NULL DEFAULT '',
    status         device_status NOT NULL DEFAULT 'PENDING',
    owner_user_id  INTEGER REFERENCES users(id) ON DELETE SET NULL,
    enrollment_token VARCHAR(128) NOT NULL DEFAULT '',
    last_seen_at   TIMESTAMPTZ,
    last_ip        VARCHAR(64)  NOT NULL DEFAULT '',
    battery_level  INTEGER      NOT NULL DEFAULT 0,
    is_online      BOOLEAN      NOT NULL DEFAULT FALSE,
    created_at     TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at     TIMESTAMPTZ  NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_devices_owner ON devices(owner_user_id);
CREATE INDEX IF NOT EXISTS idx_devices_status ON devices(status);

-- ---------------------------------------------------------------------
-- Policies (device management policies)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS policies (
    id           SERIAL PRIMARY KEY,
    name         VARCHAR(128) NOT NULL,
    description  VARCHAR(255) NOT NULL DEFAULT '',
    payload      JSONB        NOT NULL DEFAULT '{}'::jsonb,
    enabled      BOOLEAN      NOT NULL DEFAULT TRUE,
    version      INTEGER      NOT NULL DEFAULT 1,
    created_at   TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at   TIMESTAMPTZ  NOT NULL DEFAULT now()
);

-- Device <-> Policy assignment
CREATE TABLE IF NOT EXISTS device_policies (
    device_id  INTEGER NOT NULL REFERENCES devices(id) ON DELETE CASCADE,
    policy_id  INTEGER NOT NULL REFERENCES policies(id) ON DELETE CASCADE,
    PRIMARY KEY (device_id, policy_id)
);

-- ---------------------------------------------------------------------
-- Configs (key/value configuration, synced to clients)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS configs (
    id           SERIAL PRIMARY KEY,
    config_key   VARCHAR(128) NOT NULL UNIQUE,
    config_value TEXT         NOT NULL DEFAULT '',
    description  VARCHAR(255) NOT NULL DEFAULT '',
    category     VARCHAR(64)  NOT NULL DEFAULT 'general',
    enabled      BOOLEAN      NOT NULL DEFAULT TRUE,
    version      INTEGER      NOT NULL DEFAULT 1,
    created_at   TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at   TIMESTAMPTZ  NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------
-- Keyword categories
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS keyword_categories (
    id           SERIAL PRIMARY KEY,
    name         VARCHAR(128) NOT NULL UNIQUE,
    description  VARCHAR(255) NOT NULL DEFAULT '',
    created_at   TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at   TIMESTAMPTZ  NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------
-- Keywords
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS keywords (
    id           SERIAL PRIMARY KEY,
    term         VARCHAR(255) NOT NULL,
    category_id  INTEGER REFERENCES keyword_categories(id) ON DELETE SET NULL,
    severity     keyword_severity NOT NULL DEFAULT 'MEDIUM',
    match_type   VARCHAR(32)  NOT NULL DEFAULT 'CONTAINS', -- CONTAINS | EXACT | REGEX
    enabled      BOOLEAN      NOT NULL DEFAULT TRUE,
    description  VARCHAR(255) NOT NULL DEFAULT '',
    version      INTEGER      NOT NULL DEFAULT 1,
    created_at   TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at   TIMESTAMPTZ  NOT NULL DEFAULT now(),
    UNIQUE (term, category_id)
);
CREATE INDEX IF NOT EXISTS idx_keywords_enabled ON keywords(enabled);
CREATE INDEX IF NOT EXISTS idx_keywords_category ON keywords(category_id);

-- ---------------------------------------------------------------------
-- Keyword hits (events uploaded by clients)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS keyword_hits (
    id            BIGSERIAL PRIMARY KEY,
    keyword_id    INTEGER REFERENCES keywords(id) ON DELETE SET NULL,
    keyword_term  VARCHAR(255) NOT NULL,        -- denormalized snapshot
    device_id     INTEGER REFERENCES devices(id) ON DELETE SET NULL,
    device_uid    VARCHAR(128) NOT NULL DEFAULT '',
    source_module VARCHAR(128) NOT NULL DEFAULT '',
    matched_text  TEXT         NOT NULL DEFAULT '',
    context       TEXT         NOT NULL DEFAULT '',
    severity      keyword_severity NOT NULL DEFAULT 'MEDIUM',
    occurred_at   TIMESTAMPTZ  NOT NULL DEFAULT now(),
    acknowledged  BOOLEAN      NOT NULL DEFAULT FALSE,
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_hits_device ON keyword_hits(device_id);
CREATE INDEX IF NOT EXISTS idx_hits_keyword ON keyword_hits(keyword_id);
CREATE INDEX IF NOT EXISTS idx_hits_occurred ON keyword_hits(occurred_at);
CREATE INDEX IF NOT EXISTS idx_hits_severity ON keyword_hits(severity);

-- ---------------------------------------------------------------------
-- Device logs (uploaded from clients)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS device_logs (
    id          BIGSERIAL PRIMARY KEY,
    device_id   INTEGER REFERENCES devices(id) ON DELETE SET NULL,
    device_uid  VARCHAR(128) NOT NULL DEFAULT '',
    level       log_level    NOT NULL DEFAULT 'INFO',
    tag         VARCHAR(128) NOT NULL DEFAULT '',
    message     TEXT         NOT NULL DEFAULT '',
    occurred_at TIMESTAMPTZ  NOT NULL DEFAULT now(),
    created_at  TIMESTAMPTZ  NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_devlogs_device ON device_logs(device_id);
CREATE INDEX IF NOT EXISTS idx_devlogs_level ON device_logs(level);
CREATE INDEX IF NOT EXISTS idx_devlogs_occurred ON device_logs(occurred_at);

-- ---------------------------------------------------------------------
-- System logs (server-side)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS system_logs (
    id          BIGSERIAL PRIMARY KEY,
    level       log_level    NOT NULL DEFAULT 'INFO',
    source      VARCHAR(128) NOT NULL DEFAULT 'server',
    message     TEXT         NOT NULL DEFAULT '',
    meta        JSONB        NOT NULL DEFAULT '{}'::jsonb,
    created_at  TIMESTAMPTZ  NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_syslogs_level ON system_logs(level);
CREATE INDEX IF NOT EXISTS idx_syslogs_created ON system_logs(created_at);

-- ---------------------------------------------------------------------
-- Operation logs (admin audit trail)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS operation_logs (
    id          BIGSERIAL PRIMARY KEY,
    user_id     INTEGER REFERENCES users(id) ON DELETE SET NULL,
    username    VARCHAR(64)  NOT NULL DEFAULT '',
    action      VARCHAR(128) NOT NULL,
    resource    VARCHAR(128) NOT NULL DEFAULT '',
    detail      TEXT         NOT NULL DEFAULT '',
    ip          VARCHAR(64)  NOT NULL DEFAULT '',
    user_agent  VARCHAR(255) NOT NULL DEFAULT '',
    created_at  TIMESTAMPTZ  NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_oplogs_user ON operation_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_oplogs_created ON operation_logs(created_at);

-- ---------------------------------------------------------------------
-- App versions (for auto-update check)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS app_versions (
    id            SERIAL PRIMARY KEY,
    version_name  VARCHAR(32)  NOT NULL,
    version_code  INTEGER      NOT NULL UNIQUE,
    download_url  VARCHAR(512) NOT NULL DEFAULT '',
    changelog     TEXT         NOT NULL DEFAULT '',
    force_update  BOOLEAN      NOT NULL DEFAULT FALSE,
    enabled       BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT now()
);

-- =====================================================================
-- Seed data
-- =====================================================================
-- NOTE: password hashes below are bcrypt for "Admin@123" and "User@123".
-- The backend seed (prisma/seed.ts) will (re)generate these deterministically;
-- this SQL seed is provided for pure-SQL bootstrapping.
-- =====================================================================

-- Roles
INSERT INTO roles (name, description, is_system) VALUES
    ('SUPER_ADMIN', 'Super administrator with full access', TRUE),
    ('ADMIN', 'Administrator', TRUE),
    ('OPERATOR', 'Operator with limited management access', TRUE),
    ('DEVICE_USER', 'Enterprise device end-user', TRUE)
ON CONFLICT (name) DO NOTHING;

-- Permissions
INSERT INTO permissions (code, name, "group") VALUES
    ('user:read',      'View users',           'user'),
    ('user:write',     'Manage users',         'user'),
    ('role:read',      'View roles',           'role'),
    ('role:write',     'Manage roles',         'role'),
    ('device:read',    'View devices',         'device'),
    ('device:write',   'Manage devices',       'device'),
    ('policy:read',    'View policies',        'policy'),
    ('policy:write',   'Manage policies',      'policy'),
    ('config:read',    'View configs',         'config'),
    ('config:write',   'Manage configs',       'config'),
    ('keyword:read',   'View keywords',        'keyword'),
    ('keyword:write',  'Manage keywords',      'keyword'),
    ('hit:read',       'View keyword hits',    'keyword'),
    ('hit:write',      'Manage keyword hits',  'keyword'),
    ('log:read',       'View logs',            'log'),
    ('dashboard:read', 'View dashboard',       'dashboard'),
    ('export:read',    'Export data',          'export')
ON CONFLICT (code) DO NOTHING;

-- SUPER_ADMIN + ADMIN get every permission
INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r CROSS JOIN permissions p
WHERE r.name IN ('SUPER_ADMIN', 'ADMIN')
ON CONFLICT DO NOTHING;

-- OPERATOR gets read + device/keyword write
INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r CROSS JOIN permissions p
WHERE r.name = 'OPERATOR'
  AND p.code IN ('user:read','role:read','device:read','device:write',
                 'policy:read','config:read','keyword:read','keyword:write',
                 'hit:read','hit:write','log:read','dashboard:read','export:read')
ON CONFLICT DO NOTHING;

-- DEVICE_USER gets minimal read
INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r CROSS JOIN permissions p
WHERE r.name = 'DEVICE_USER'
  AND p.code IN ('device:read','policy:read','config:read','keyword:read')
ON CONFLICT DO NOTHING;

-- Users (password: Admin@123 / User@123 — bcrypt, cost 10)
INSERT INTO users (username, email, full_name, password_hash, role_id, department, phone, enabled)
SELECT 'admin', 'admin@company.com', 'System Administrator',
       '$2b$10$N9qo8uLOickgx2ZMRZoMy.Mrq4S8mQ0CQ4z9wZ6M9YJ8sQZ5w5wG', -- placeholder, regenerated by seed.ts
       r.id, 'IT', '13800000000', TRUE
FROM roles r WHERE r.name = 'SUPER_ADMIN'
ON CONFLICT (username) DO NOTHING;

-- Keyword categories
INSERT INTO keyword_categories (name, description) VALUES
    ('Compliance', 'Regulatory / compliance related terms'),
    ('Security',   'Security sensitive terms'),
    ('DataLeak',   'Potential data-leak indicators'),
    ('General',    'General monitored terms')
ON CONFLICT (name) DO NOTHING;

-- Keywords
INSERT INTO keywords (term, category_id, severity, match_type, enabled, description)
SELECT v.term, c.id, v.severity::keyword_severity, v.match_type, TRUE, v.description
FROM (VALUES
    ('confidential', 'Compliance', 'HIGH',     'CONTAINS', 'Confidential marker'),
    ('password',     'Security',   'CRITICAL', 'CONTAINS', 'Password leak indicator'),
    ('secret',       'Security',   'HIGH',     'CONTAINS', 'Secret marker'),
    ('内部资料',      'DataLeak',   'HIGH',     'CONTAINS', 'Internal document marker'),
    ('测试',          'General',    'LOW',      'CONTAINS', 'Test keyword')
) AS v(term, cat, severity, match_type, description)
JOIN keyword_categories c ON c.name = v.cat
ON CONFLICT (term, category_id) DO NOTHING;

-- Configs
INSERT INTO configs (config_key, config_value, description, category, enabled) VALUES
    ('sync.interval.seconds', '900', 'Client sync interval in seconds', 'sync', TRUE),
    ('log.upload.enabled',    'true','Enable client log upload',        'log',  TRUE),
    ('heartbeat.seconds',     '60',  'Device heartbeat interval',       'sync', TRUE)
ON CONFLICT (config_key) DO NOTHING;

-- Policies
INSERT INTO policies (name, description, payload, enabled, version) VALUES
    ('Default Security Policy',
     'Baseline security policy for all enterprise devices',
     '{"require_screen_lock": true, "min_password_length": 6, "allow_camera": true, "allow_usb_debugging": false}'::jsonb,
     TRUE, 1)
ON CONFLICT DO NOTHING;

-- App version
INSERT INTO app_versions (version_name, version_code, download_url, changelog, force_update, enabled) VALUES
    ('1.0.0', 1, 'https://mdm.company.com/downloads/mdm-client-1.0.0.apk', 'Initial release', FALSE, TRUE)
ON CONFLICT (version_code) DO NOTHING;

-- =====================================================================
-- End of init.sql
-- =====================================================================
