# TenantOS Backend Feature Architecture (`backend-feature`)

## Stack & Conventions
- **Runtime**: Node.js with Express (ES Modules) and Mongoose
- **Multi-Tenant Isolation**:
  - Master DB stores tenant registry metadata (`name`, `subdomain`, `dbUri`, `status`, `branding`).
  - `tenantResolver` attaches `req.tenant` and `req.tenantDb` (isolated connection pool).
  - Tenant models (`User`, `Project`, `AuditLog`) use factory functions (`getUserModel(tenantDb)`, `getProjectModel(tenantDb)`, `getAuditLogModel(tenantDb)`) to avoid `OverwriteModelError`.
- **Auth & Security**:
  - Passwords hashed with Node `crypto.scryptSync` + per-user salt; verified via `crypto.timingSafeEqual`.
  - JWT payloads include `userId`, `tenantId`, and `role`.
  - Role guard `requireRole('owner', 'admin')` protects RBAC and settings endpoints.

## Mounted Routes (`createApiRouter`)
- `GET /api/health` — Service health check
- `POST /api/tenant/onboard` — Register a new tenant in Master DB
- `GET /api/tenant/config` — Fetch subdomain white-label branding (`tenantResolver`)
- `POST /api/auth/register` — Tenant-scoped user registration
- `POST /api/auth/login` — Tenant-scoped login & JWT issuance
- `GET|POST /api/projects` & `GET|PATCH|DELETE /api/projects/:id` — Tenant-isolated Project CRUD
- `GET /api/rbac/users`, `POST /api/rbac/invite`, `PATCH /api/rbac/users/:id/role` — RBAC user & role management (`owner`/`admin`)
- `PATCH /api/settings/branding`, `GET /api/settings/audit-logs` — Branding updates & audit logs (`owner`/`admin`)

## Seed & Verification Commands (from `server/`)
```cmd
node src/scripts/seedTenants.js
node src/scripts/seedUsersAndProjects.js