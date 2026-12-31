# TenantOS — `backend-core` API Contract (Complete Reference)

> **Scope:** Complete technical contract for the `backend-core` branch (Weeks 1–3 complete, Week 4 Commit 1 billing foundation, and **Crestline Cloud / Verdant Labs** demo rebrand). Upcoming Week 4 Commits 2–6 are documented in **Section 13** and explicitly marked **Planned (Not Yet Mounted)**.
>
> **Stack:** Node.js (ES Modules), Express `^5.3.0`, Mongoose `^9.13.4` (database-per-tenant isolated connection pooling), JWT (`jsonwebtoken`), `bcryptjs`, `helmet`, `cors`, `morgan`, `dotenv`, `stripe`, `node-cron`.

---

## 1. Base URLs, Headers & Subdomain Resolution

- **Local Dev Base URL:** `http://<subdomain>.localhost:5000`
- **Root (No Tenant) Base URL:** `http://localhost:5000` *(only valid for `GET /api/health`)*
- **Dev-Only Subdomain Header Fallback (`NODE_ENV !== 'production'`):** `x-tenant-subdomain: <subdomain>` *(for PowerShell / Postman / Thunder Client)*
- **Auth Header (Protected Routes):** `Authorization: Bearer <jwt_token>`
- **Content-Type:** `application/json` *(note: planned Stripe webhook will use raw body)*

### Subdomain Resolution Rules (`server/src/utils/subdomain.js`)
1. Reads `x-forwarded-host` first, then `host`.
2. Strips port (`:5000`), lowercases, and splits on comma (takes first host).
3. Extracts `<candidate>` before `.<BASE_DOMAIN>` (default `localhost`).
4. **Validation (`isValidSubdomain`):**
   - Regex: `/^[a-z0-9](?:[a-z0-9-]{1,61}[a-z0-9])?$/`
   - Rejects bare `BASE_DOMAIN`, IPv4 addresses, multi-level subdomains (e.g., `a.b.localhost`), and reserved subdomains (`www`, `api`, `admin`, `app`, `mail`).
5. **Dev Fallback:** If host extraction yields `null` and `NODE_ENV !== 'production'`, falls back to validated `req.headers['x-tenant-subdomain']`.
6. **Failures:** Returns `400` if missing/invalid, `404` if not found in Master DB, `403` if tenant `status !== 'active'` (`suspended` or `pending`).

### Standard Response Envelopes & Errors
Most endpoints return:
- **Success:** `{ "success": true, "data": ... }` *(list endpoints also include `"count": <number>`)*
- **Error:** `{ "success": false, "message": "<reason>" }`
- **Unmatched Route (`404`):** `{ "success": false, "message": "Route not found: <METHOD> <originalUrl>" }`
- **Global Error Handler:** `{ "success": false, "message": err.message || "Internal Server Error" }` *(uses `err.statusCode || 500`)*

| HTTP Status | Meaning |
| :--- | :--- |
| `200 OK` | Request succeeded |
| `201 Created` | Resource created (`register`, `createProject`, `createRole`) |
| `400 Bad Request` | Missing/invalid subdomain, malformed ObjectId, missing body field, invalid role/permission/flag/password |
| `401 Unauthorized` | Missing/malformed `Bearer` token, expired/invalid JWT, bad credentials, or user deleted from tenant DB |
| `403 Forbidden` | Suspended/pending tenant, inactive user, **cross-tenant JWT replay**, missing `action:resource` permission, disabled feature flag, or protected system role mutation |
| `404 Not Found` | Unknown tenant subdomain, project/role/user not found in tenant DB, or unmounted route |
| `409 Conflict` | Duplicate email in tenant, duplicate role slug in tenant, or deleting a custom role still assigned to user(s) |
| `429 Too Many Requests` | *(Planned — Week 4 Commit 4)* Per-tenant rate limit exceeded |
| `503 Service Unavailable` | Live Stripe Checkout/Webhook called without `STRIPE_SECRET_KEY` / `STRIPE_WEBHOOK_SECRET` |

---

## 2. Express Middleware Pipeline (`server/src/app.js`)

Global middleware order:
1. `helmet()`
2. `cors({ origin: true, credentials: true })`
3. `express.json()` *(in Week 4 Commit 3, `POST /api/billing/webhook` will be registered with `express.raw()` BEFORE this line)*
4. `morgan('dev')`
5. Route mounts:
   - `GET /api/health`
   - `/api/tenant` (`tenant.routes.js`)
   - `/api/auth` (`auth.routes.js`)
   - `/api/projects` (`project.routes.js`)
   - `/api/roles` (`role.routes.js`)
6. `404` catch-all handler
7. Global error handler

Per-route guard chain on protected routes:
`tenantResolver` → `authenticate` → `authorizePermission(action, resource)` *(and optionally `requireFeatureFlag(flagKey)`)*

---

## 3. Health Check

- **Endpoint:** `GET /api/health`
- **Tenant Subdomain Required:** No
- **Auth Required:** No
- **Current Response (`200 OK`):**

```json
{
  "status": "ok",
  "service": "TenantOS Backend",
  "timestamp": "2026-12-31T14:21:00.000Z"
}
```

> **Note:** `success: true` is **not** in the current response; it is scheduled to be added in Week 4 Commit 5 alongside pool telemetry. Clients should check `res.ok` and `data.status === "ok"`.

---

## 4. Tenant Context & White-Label Branding (`/api/tenant`)

Used by the frontend on load to detect the active tenant from `window.location.host` and inject CSS theme variables, title, logo, and favicon.

- **Endpoint:** `GET /api/tenant/context`
- **Tenant Subdomain Required:** Yes
- **Auth Required:** No
- **Privacy Guarantee:** Runs `tenant.toPublicConfig()` — **never exposes `dbUri` or `billing` fields**.
- **Success Response (`200 OK`):**

```json
{
  "success": true,
  "data": {
    "id": "6773...",
    "name": "Crestline Cloud",
    "subdomain": "crestline",
    "status": "active",
    "branding": {
      "primaryColor": "#2563EB",
      "secondaryColor": "#1E293B",
      "logoUrl": "[https://placehold.co/180x48/2563EB/FFFFFF?text=Crestline+Cloud](https://placehold.co/180x48/2563EB/FFFFFF?text=Crestline+Cloud)",
      "faviconUrl": ""
    }
  }
}
```

- **Errors:** `400` (`Tenant subdomain is missing or invalid`), `404` (`Tenant '<subdomain>' not found`), `403` (`Tenant '<subdomain>' is currently <status>`).

---

## 5. Tenant-Scoped Authentication (`/api/auth`)

All routes run `tenantResolver` and query **strictly** against `req.tenantDb`.

### JWT Payload (`server/src/utils/jwt.js`)
Signed with `process.env.JWT_SECRET` and `expiresIn: process.env.JWT_EXPIRES_IN || '7d'`:

```json
{
  "sub": "<user._id>",
  "tenantId": "<tenant.id>",
  "subdomain": "crestline",
  "role": "owner",
  "iat": 1767190000,
  "exp": 1767794800
}
```

### Cross-Tenant Replay Guard (`server/src/middleware/auth.middleware.js`)
`authenticate` enforces:
```js
decoded.subdomain !== req.tenant.subdomain ||
String(decoded.tenantId) !== String(req.tenant.id)
```
Violation immediately returns **`403 Forbidden`**:
```json
{
  "success": false,
  "message": "Cross-tenant access denied: token does not belong to this tenant"
}
```
It then loads the user from `req.tenantDb` (verifying existence `401` and `status === 'active'` `403`) and attaches `toSafeObject()` + dynamically resolved `roleSlug`, `roleName`, `permissionMatrix`, and `permissions` onto `req.user`.

### 5.1 Register User
- **Endpoint:** `POST /api/auth/register`
- **Auth Required:** No
- **Request Body:**
  - `name` *(string, required)*
  - `email` *(string, required, lowercased/trimmed, unique per tenant DB)*
  - `password` *(string, required, min 6 characters, hashed with `bcryptjs` cost `10`)*
  - `role` *(string, optional, defaults to `manager`; aliases like `member` normalize to `manager`; must match a Role document in `req.tenantDb` or a `SYSTEM_ROLE_TEMPLATES` entry)*

```json
{
  "name": "Souvik",
  "email": "souvik@crestline.io",
  "password": "password123",
  "role": "owner"
}
```

- **Success Response (`201 Created`):**

```json
{
  "success": true,
  "data": {
    "token": "<jwt>",
    "user": {
      "id": "6773...",
      "name": "Souvik",
      "email": "souvik@crestline.io",
      "role": "owner",
      "roleRef": "6773...",
      "featureFlags": {
        "betaDashboard": false,
        "billingAccess": false
      },
      "status": "active",
      "createdAt": "2026-12-31T14:00:00.000Z",
      "updatedAt": "2026-12-31T14:00:00.000Z",
      "roleSlug": "owner",
      "roleName": "Owner",
      "permissionMatrix": [
        { "resource": "*", "actions": ["*"] }
      ],
      "permissions": [
        "view_dashboard",
        "manage_roles",
        "invite_users",
        "edit_billing",
        "toggle_features",
        "*:*",
        "dashboard:read",
        "projects:read",
        "projects:create",
        "projects:update",
        "projects:delete",
        "roles:read",
        "roles:manage",
        "users:read",
        "users:invite",
        "users:update",
        "features:read",
        "features:toggle",
        "billing:read",
        "billing:edit"
      ]
    },
    "tenant": {
      "id": "6773...",
      "subdomain": "crestline",
      "name": "Crestline Cloud"
    }
  }
}
```

- **Errors:** `400` (missing fields / short password / invalid role), `409` (email already exists in this tenant).

### 5.2 Login
- **Endpoint:** `POST /api/auth/login`
- **Auth Required:** No
- **Request Body:**

```json
{
  "email": "souvik@crestline.io",
  "password": "password123"
}
```

- **Success Response (`200 OK`):** Same `{ success: true, data: { token, user, tenant } }` shape as Register.
- **Errors:** `400` (missing email/password), `401` (`Invalid email or password`), `403` (`User account is <status>`).

### 5.3 Current User Profile
- **Endpoint:** `GET /api/auth/me`
- **Auth Required:** Yes (`Bearer <token>`)
- **Success Response (`200 OK`):** Returns `{ success: true, data: { user: req.user, tenant: req.tenant } }` *(where `tenant` includes `status` and `branding` from `toPublicConfig()`).*
- **Errors:** `401` (missing/expired/invalid token or deleted user), `403` (cross-tenant replay or non-active user).

---

## 6. Tenant-Isolated Projects (`/api/projects`)

All routes chain `tenantResolver` + `authenticate` + `authorizePermission(action, resource)`.

| Method | Endpoint | Required Permission | Default Roles Permitted | Description |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/projects` | `read:projects` | `owner`, `admin`, `manager` (`member`), `viewer` | List tenant projects sorted by `createdAt: -1` (optional `?status=active\|completed\|archived`) |
| `GET` | `/api/projects/:id` | `read:projects` | `owner`, `admin`, `manager` (`member`), `viewer` | Get a single project by ObjectId |
| `POST` | `/api/projects` | `create:projects` | `owner`, `admin`, `manager` (`member`) | Create a project (`viewer` gets `403`) |
| `PATCH` | `/api/projects/:id` | `update:projects` | `owner`, `admin`, `manager` (`member`) | Update `name`, `description`, and/or `status` |
| `DELETE` | `/api/projects/:id` | `delete:projects` | `owner`, `admin` | Delete a project (`manager`/`member` & `viewer` get `403`) |

### Create / Update Request Body
```json
{
  "name": "Zero-Trust Edge Rollout",
  "description": "Crestline Cloud regional API gateway and WAF deployment",
  "status": "active"
}
```
- `name`: required on `POST` (2–120 chars, trimmed)
- `description`: optional (default `""`, max 1000 chars)
- `status`: optional enum `active` | `completed` | `archived` (default `active`)
- `createdBy`: auto-set on `POST` from `req.user.id`

### Responses
- `GET /api/projects` → `200 { success: true, count: <n>, data: [ ...projects ] }`
- `GET /api/projects/:id` → `200 { success: true, data: project }`
- `POST /api/projects` → `201 { success: true, data: project }`
- `PATCH /api/projects/:id` → `200 { success: true, data: project }`
- `DELETE /api/projects/:id` → `200 { success: true, message: "Project deleted successfully" }`
- **Errors:** `400` (`Invalid project ID format` / missing name), `401`, `403` (`Access denied: missing permission '<action>:projects' for role '<role>'`), `404` (`Project not found in this tenant`).

---

## 7. Dynamic RBAC, Custom Roles & Feature Flags (`/api/roles`)

All routes chain `tenantResolver` + `authenticate` + `authorizePermission(...)`. Static routes (`/permissions`, `/users/:id/flags`) are mounted **before** `/:id`. Permission edits take effect on the very next request because `authenticate` resolves roles live from `req.tenantDb`.

| Method | Endpoint | Required Permission | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/roles/permissions` | `read:roles` | Return valid resources, actions, wildcard (`*`), and feature flag keys |
| `GET` | `/api/roles` | `read:roles` | List all system + custom roles in the active tenant with `assignedUsersCount` |
| `POST` | `/api/roles` | `manage:roles` | Create a custom tenant-scoped role (`isSystem: false`) |
| `PATCH` | `/api/roles/:id` | `manage:roles` | Update role `name`, `slug`, `description`, or `permissions` |
| `DELETE` | `/api/roles/:id` | `manage:roles` | Delete an unassigned custom role |
| `PATCH` | `/api/roles/users/:id/flags` | `toggle:features` | Toggle per-user `betaDashboard` / `billingAccess` boolean flags |

### 7.1 Permission Catalog (`GET /api/roles/permissions`)
```json
{
  "success": true,
  "data": {
    "resources": ["dashboard", "projects", "roles", "users", "features", "billing"],
    "actions": ["read", "create", "update", "delete", "invite", "manage", "toggle", "edit"],
    "wildcard": "*",
    "featureFlags": ["betaDashboard", "billingAccess"]
  }
}
```

### 7.2 List Roles (`GET /api/roles`)
Sorted by `isSystem: -1, createdAt: 1`. Each item returns:
```json
{
  "id": "6773...",
  "name": "Manager",
  "slug": "manager",
  "description": "Create/update projects, invite users, and toggle feature flags",
  "isSystem": true,
  "permissions": [
    { "resource": "dashboard", "actions": ["read"] },
    { "resource": "projects", "actions": ["read", "create", "update"] },
    { "resource": "users", "actions": ["read", "invite"] },
    { "resource": "features", "actions": ["read", "toggle"] }
  ],
  "frontendPermissions": ["view_dashboard", "invite_users", "toggle_features"],
  "assignedUsersCount": 1,
  "createdAt": "2026-12-31T14:00:00.000Z",
  "updatedAt": "2026-12-31T14:00:00.000Z"
}
```

### 7.3 Create Custom Role (`POST /api/roles`)
- `name` required; `slug` optional (auto-slugified from `name`, regex `/^[a-z0-9-]+$/`); `description` optional; `permissions` optional (defaults to `[]`, entries merged/deduplicated by `resource`).
```json
{
  "name": "QA Reviewer",
  "slug": "qa-reviewer",
  "description": "Read-only access to projects and dashboard",
  "permissions": [
    { "resource": "dashboard", "actions": ["read"] },
    { "resource": "projects", "actions": ["read"] }
  ]
}
```
- **Response (`201 Created`):** `{ success: true, data: <formatted role> }`
- **Errors:** `400` (empty name, invalid slug, reserved alias like `member`, invalid resource/action/empty actions array), `409` (slug already exists in tenant).

### 7.4 Update Role (`PATCH /api/roles/:id`)
- Accepts any subset of `{ name, slug, description, permissions }`.
- Renaming a **custom** role's `slug` automatically updates `User.role` on all users referencing `roleRef: role._id`.
- **Protections:**
  - `403`: Renaming a `isSystem: true` role's slug
  - `403`: Modifying permissions on the system `owner` role
  - `400`: Invalid ObjectId, empty update, invalid slug/name/permissions, or reserved alias (`member`)
  - `409`: New slug collides with another role in the same tenant

### 7.5 Delete Role (`DELETE /api/roles/:id`)
- **Protections:**
  - `403`: System role (`isSystem: true`) cannot be deleted
  - `409`: Role still has `assignedUsersCount > 0`
  - `400`: Invalid ObjectId, `404`: Role not found
- **Response (`200 OK`):** `{ "success": true, "message": "Role '<slug>' deleted successfully" }`

### 7.6 Update User Feature Flags (`PATCH /api/roles/users/:id/flags`)
Accepts **either** nested or flat format (uses dot-notation `$set` so updating one flag never resets the other):
```json
{ "featureFlags": { "betaDashboard": true } }
```
*or:*
```json
{ "betaDashboard": true, "billingAccess": false }
```
- **Allowed keys:** `betaDashboard`, `billingAccess` (must be strictly `boolean`).
- **Response (`200 OK`):** `{ "success": true, "data": <user.toSafeObject()> }`
- **Errors:** `400` (invalid ObjectId, empty body, unknown flag key, non-boolean value), `403` (missing `toggle:features`), `404` (user not found in tenant).

---

## 8. Permission Matrix & RBAC Helpers (`config/permissions.js`, `middleware/rbac.middleware.js`)

### Catalog & Mappings
- **Resources (`ALL_RESOURCES`):** `dashboard`, `projects`, `roles`, `users`, `features`, `billing` *(plus wildcard `*`)*
- **Actions (`ALL_ACTIONS`):** `read`, `create`, `update`, `delete`, `invite`, `manage`, `toggle`, `edit` *(plus wildcard `*`)*
- **Feature Flags (`VALID_FEATURE_FLAGS`):** `betaDashboard`, `billingAccess`
- **Legacy Alias (`LEGACY_ROLE_ALIASES`):** `member` → `manager`
- **Flat Frontend Permission Map (`FRONTEND_PERMISSION_MAP`):**

| Frontend Key | Backend `(resource, action)` |
| :--- | :--- |
| `view_dashboard` | `dashboard:read` |
| `manage_roles` | `roles:manage` |
| `invite_users` | `users:invite` |
| `edit_billing` | `billing:edit` |
| `toggle_features` | `features:toggle` |

### Default System Role Matrix (`SYSTEM_ROLE_TEMPLATES`)

| Role (`slug`) | `dashboard` | `projects` | `roles` | `users` | `features` | `billing` |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Owner** (`owner`) | `*` | `*` | `*` | `*` | `*` | `*` |
| **Admin** (`admin`) | `read` | `read`, `create`, `update`, `delete` | `read`, `manage` | `read`, `invite`, `update` | `read`, `toggle` | `read`, `edit` |
| **Manager** (`manager`, alias `member`) | `read` | `read`, `create`, `update` | — | `read`, `invite` | `read`, `toggle` | — |
| **Viewer** (`viewer`) | `read` | `read` | — | — | — | — |

### Permission Expansion & Middleware Exports
- **`expandPermissions(matrix)`**: Returns flat frontend keys + explicit `resource:action` pairs. For `owner` (`*:*`), returns `*:*`, all admin `resource:action` keys, and all flat frontend keys.
- **`resolveUserAccess(tenantDb, user)`**: Queries `Role` via `user.roleRef` (or normalized `slug`). Falls back to `SYSTEM_ROLE_TEMPLATES` only when `roleRef` is absent (pre-seed compatibility).
- **`authorizePermission(action, resource)`**: Checks `req.user.permissionMatrix` dynamically (`401` unauth, `403` missing permission).
- **`requireFeatureFlag(flagKey)`**: Checks `req.user.featureFlags[flagKey]` (`401` unauth, `403` disabled).
- **`authorizeRoles(...allowedRoles)`**: Retained for backward compatibility (normalizes legacy aliases like `member` → `manager`).

---

## 9. Database Models & Connection Pooling

### 9.1 Master DB (`tenantos_master`, `maxPoolSize: 10`)
- **`Tenant` (`server/src/models/master/Tenant.model.js`)**
  - `name` (2–100 chars, required), `subdomain` (unique, indexed, lowercase regex), `dbUri` (`select: false`), `status` (`active` | `suspended` | `pending`, indexed)
  - `branding`: `{ primaryColor: '#2563EB', secondaryColor: '#1E293B', logoUrl: '', faviconUrl: '' }` *(hex regex validated)*
  - `billing`: `{ stripeCustomerId: null, stripeSubscriptionId: null, plan: 'free' | 'pro' | 'enterprise' }`
  - `toPublicConfig()` → `{ id, name, subdomain, status, branding }`
- **`UsageLog` (`server/src/models/master/UsageLog.model.js`)** *(Week 4 Commit 1)*
  - `tenantId` (ref `Tenant`, indexed), `subdomain`, `bucketStart` (UTC hour truncated via `getUtcHourBucket()`), `requestCount` (min `0`), `synced` (bool, indexed), `syncedAt`, `stripeEventId`, `syncMode` (`live` | `dry-run` | `null`), `syncAttempts`, `lastError`, timestamps
  - Unique index: `{ subdomain: 1, bucketStart: 1 }`; cron index: `{ synced: 1, bucketStart: 1 }`
  - Helpers: `getUtcHourBucket(date)`, `getCurrentBillingCycleStart(date)`, `getUsageLogModel()`

### 9.2 Tenant-Isolated DBs (`tenantos_<subdomain>`, `maxPoolSize: 5` each)
Managed by `server/src/config/tenantDbManager.js` (cached `Map` keyed by `subdomain`, auto-deleted on `disconnected`, exposes `getActiveTenantCount()` and `closeAllTenantConnections()` called on `SIGINT`/`SIGTERM` in `server.js`). All models bind strictly via factory functions taking `tenantDb` (zero global `mongoose.model()` calls):
- **`User` (`getUserModel(tenantDb)`):** `name`, `email` (unique, lowercase), `passwordHash` (`select: false`), `role` (lowercase string, default `'viewer'`), `roleRef` (ObjectId ref `'Role'`), `featureFlags: { betaDashboard: false, billingAccess: false }`, `status` (`active` | `invited` | `suspended`), timestamps, `toSafeObject()`.
- **`Role` (`getRoleModel(tenantDb)`):** `name`, `slug` (unique, `/^[a-z0-9-]+$/`), `description`, `permissions: [{ resource, actions }]`, `isSystem`, timestamps.
- **`Project` (`getProjectModel(tenantDb)`):** `name` (2–120 chars), `description` (max 1000), `status` (`active` | `archived` | `completed`, indexed), `createdBy` (ref `User`), timestamps.

---

## 10. Billing Plans & Stripe Billing Meters Service (Week 4 Commit 1)

### Plan Configuration (`server/src/config/plans.js`)

| Plan (`id`) | Included Requests / Month | Overage Rate (USD / req) | Rate Limit (RPM) | Warning Threshold | Stripe Price Env Key |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `free` | `1,000` | `$0.000` | `30` | `80%` | `STRIPE_PRICE_ID_FREE` |
| `pro` | `10,000` | `$0.002` | `120` | `80%` | `STRIPE_PRICE_ID_PRO` |
| `enterprise` | `100,000` | `$0.001` | `300` | `80%` | `STRIPE_PRICE_ID_ENTERPRISE` |

`calculateEstimatedOverage(plan, totalRequests)` returns:
`{ includedRequests, overageRequests, overageRateUsd, estimatedOverageUsd, quotaPercent, warningTriggered }`.

### Stripe Service (`server/src/services/stripeService.js`)
Uses Stripe's **Billing Meters API** (`stripe.billing.meterEvents.create()`), not deprecated legacy usage records:
- `getMeterEventName()` → `process.env.STRIPE_METER_EVENT_NAME || 'tenantos_api_requests'`
- `getStripeMode()` → `'live'` if `STRIPE_SECRET_KEY` is set, otherwise `'dry-run'`
- `buildMeterEventIdentifier(subdomain, bucketStart)` → deterministic `tenantos-<subdomain>-<epochSec>` (≤ 100 chars for retry idempotency)
- Timestamp clamped safely between **−34 days** and **+4 minutes** from current Unix time
- **`reportMeterUsage(...)`**: Automatically returns `{ skipped: false, mode: 'dry-run', eventId: 'dryrun_...', value: '<count>', reason }` when `STRIPE_SECRET_KEY` or `stripeCustomerId` is missing; skips `quantity === 0`
- **`createMeteredCheckoutSession(...)`**: Subscription Checkout session without `quantity` on metered `line_items` (`503` if key missing)
- **`constructWebhookEvent(rawBody, signature)`**: Verifies `stripe-signature` via `STRIPE_WEBHOOK_SECRET` (`503` if unconfigured)

---

## 11. Environment Variables & npm Scripts

### `server/.env.example` (Current)
```env
PORT=5000
NODE_ENV=development
BASE_DOMAIN=localhost
MASTER_DB_URI=mongodb://127.0.0.1:27017/tenantos_master
JWT_SECRET=tenantos_super_secret_dev_key_change_in_prod
JWT_EXPIRES_IN=7d
```

### Optional Week 4 Env Vars (Billing / Cron / Rate Limit / Pool)
```env
STRIPE_SECRET_KEY=
STRIPE_WEBHOOK_SECRET=
STRIPE_METER_EVENT_NAME=tenantos_api_requests
STRIPE_PRICE_ID_FREE=
STRIPE_PRICE_ID_PRO=
STRIPE_PRICE_ID_ENTERPRISE=
USAGE_SYNC_CRON=*/5 * * * *
POOL_IDLE_TTL_MS=900000
```

### npm Scripts (`server/package.json`)
| Command | Purpose |
| :--- | :--- |
| `npm run start` | Run production server (`node server.js`) |
| `npm run dev` | Run dev server with auto-reload (`nodemon server.js`) |
| `npm run seed:master` | Idempotently seed `Crestline Cloud` & `Verdant Labs` in Master DB |
| `npm run seed:tenants` | Idempotently seed system roles, users (`roleRef` + `featureFlags`), and projects per tenant DB |
| `npm run audit` | *(Planned — Week 4 Commit 6)* Automated security, isolation, RBAC, rate-limit & billing audit |

---

## 12. Rebranded Seeded Demo Data (`password123` for all accounts)

Both seed scripts are idempotent. Notice **Souvik, Syentika, and Divya hold different roles across the two tenants** to demonstrate cross-tenant RBAC isolation directly during review.

| Tenant Name | Subdomain | Database Name | Plan | Branding (`primary` / `secondary`) | Seeded Accounts & Default Flags | Seeded Projects |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Crestline Cloud** | `crestline` | `tenantos_crestline` | `pro` | `#2563EB` / `#1E293B` | `souvik@crestline.io` (`owner`, both flags `true`)<br>`syentika@crestline.io` (`admin`, both `true`)<br>`divya@crestline.io` (`member` → `manager`, `betaDashboard: true`)<br>`viewer@crestline.io` (`viewer`, both `false`) | *Zero-Trust Edge Rollout* (`active`)<br>*Metered Invoice Portal* (`completed`)<br>*SOC2 Audit Readiness* (`active`) |
| **Verdant Labs** | `verdant` | `tenantos_verdant` | `enterprise` | `#10B981` / `#064E3B` | `syentika@verdantlabs.io` (`owner`, both `true`)<br>`divya@verdantlabs.io` (`admin`, both `true`)<br>`souvik@verdantlabs.io` (`viewer`, both `false`) | *Real-Time Telemetry Pipeline* (`active`)<br>*Partner Portal Redesign* (`active`) |

---

## 13. Planned `backend-core` Additions (Week 4 Commits 2–6 — **Not Yet Mounted**)

| Commit | Planned Components / Endpoints | Notes |
| :--- | :--- | :--- |
| **Commit 2** | `middleware/usageTracker.middleware.js`, `jobs/usageSync.job.js` (`node-cron`) | Hooks `res.on('finish')` for atomic Master DB `$inc` (skips `/api/health`); cron flushes unsynced hourly buckets via `reportMeterUsage()` with clean shutdown in `server.js`. |
| **Commit 3** | `GET /api/billing/usage`<br>`POST /api/billing/sync`<br>`POST /api/billing/checkout`<br>`POST /api/billing/webhook` | Cycle totals, hourly series, quota %, overage estimate, `dry-run`/`live` mode, manual sync trigger, Checkout (no `quantity`), and raw-body signature-verified webhook updating `Tenant.billing`. |
| **Commit 4** | `middleware/rateLimiter.middleware.js` | Per-tenant sliding window keyed by `subdomain` + plan RPM. Emits `X-RateLimit-*` and `X-TenantOS-Quota-*` headers (`80%` warning) and returns `429 Too Many Requests` (`Retry-After`). |
| **Commit 5** | `tenantDbManager.js` eviction/telemetry, `models/master/SecurityEvent.model.js`, `GET /api/tenant/telemetry`, `GET /api/health` (`success: true`) | Tracks `lastAccessedAt` & hit counts per cached connection, sweeps idle pools past `POOL_IDLE_TTL_MS`, logs blocked `403`/`429` events (no raw tokens), exposes pool & security telemetry. |
| **Commit 6** | `server/src/scripts/securityAudit.js` (`npm run audit`) | Automated PASS/FAIL suite covering health, `dbUri` privacy, subdomain guards, DB isolation, JWT replay (`403`), RBAC + custom role CRUD, `429` isolation, usage buckets, dry-run Stripe sync, and `SecurityEvent` logs. |

---

## 14. Reserved `backend-feature` Routes (Do Not Collide)

Left untouched on `backend-core` for conflict-free merging:
- `POST /api/tenant/onboard` & `GET /api/tenant/config`
- `GET /api/rbac/users`, `POST /api/rbac/invite`, `PATCH /api/rbac/users/:id/role`
- `PATCH /api/settings/branding`, `GET /api/settings/audit-logs`
- `POST /api/auth/activate`
- `server/src/models/tenant/AuditLog.model.js`

---

## 15. Quick PowerShell Verification Commands

```powershell
$hC = @{ "x-tenant-subdomain" = "crestline" }
$hV = @{ "x-tenant-subdomain" = "verdant" }

# 1. Health & Tenant Context (assert no dbUri)
Invoke-RestMethod "http://localhost:5000/api/health"
(Invoke-RestMethod "http://localhost:5000/api/tenant/context" -Headers $hC).data

# 2. Login as Souvik (owner in Crestline) & list projects
$souvikToken = (Invoke-RestMethod "http://localhost:5000/api/auth/login" -Method POST -Headers $hC -ContentType "application/json" -Body '{"email":"souvik@crestline.io","password":"password123"}').data.token
Invoke-RestMethod "http://localhost:5000/api/projects" -Headers ($hC + @{ Authorization = "Bearer $souvikToken" })

# 3. Cross-Tenant JWT Replay (Crestline token -> Verdant MUST return 403)
try {
  Invoke-RestMethod "http://localhost:5000/api/auth/me" -Headers ($hV + @{ Authorization = "Bearer $souvikToken" })
} catch {
  $_.Exception.Response.StatusCode.value__
}

# 4. Dynamic RBAC Check (Divya = member -> manager can GET, blocked 403 on DELETE)
$divyaToken = (Invoke-RestMethod "http://localhost:5000/api/auth/login" -Method POST -Headers $hC -ContentType "application/json" -Body '{"email":"divya@crestline.io","password":"password123"}').data.token
try {
  Invoke-RestMethod "http://localhost:5000/api/projects/000000000000000000000000" -Method DELETE -Headers ($hC + @{ Authorization = "Bearer $divyaToken" })
} catch {
  $_.Exception.Response.StatusCode.value__
}

# 5. List Roles & Permission Catalog (Syentika = admin in Crestline)
$syentikaToken = (Invoke-RestMethod "http://localhost:5000/api/auth/login" -Method POST -Headers $hC -ContentType "application/json" -Body '{"email":"syentika@crestline.io","password":"password123"}').data.token
Invoke-RestMethod "http://localhost:5000/api/roles" -Headers ($hC + @{ Authorization = "Bearer $syentikaToken" }) | Select-Object -ExpandProperty data | Format-Table name, slug, isSystem, assignedUsersCount
```