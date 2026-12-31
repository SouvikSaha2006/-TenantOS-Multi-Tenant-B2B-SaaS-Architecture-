# Frontend Core → Frontend Feature Integration Handoff

This guide documents the shared contracts exported from `client/` on the `frontend-core` branch so `frontend-feature` can merge Week 3 Role Management, Feature Flags, and Week 4 Stripe Metered Billing cleanly without breaking core infrastructure.

## Zero-Conflict Merge Guarantee
- All frontend code lives strictly inside `client/` (matching `frontend-feature`).
- `client/src/services/rbacService.js` is **completely untouched** and preserves all existing exports (`fetchRbacUsers`, `inviteRbacUser`, `updateRbacUserRole`, `updateTenantBranding`, `fetchAuditLogs`, `onboardTenant`).
- `client/package.json` uses **zero extra packages**:
  - `react@^18.3.1`, `react-dom@^18.3.1`, `react-router-dom@^6.26.2`, `styled-components@^6.1.13`
  - `@vitejs/plugin-react@^4.3.1`, `vite@^5.4.12`
- All new Week 3/4 integrations and the 5 Enterprise USPs live in **new standalone additive modules** with dual named + default exports.
- Pure inline SVG is used for all icons (`src/components/Icons.jsx`), the hourly API usage chart (`UsageChart.jsx`), and DB pool meters (`PoolTelemetryCard.jsx`).

## Additive Modules Added on `frontend-core`

### Services
- `src/services/billingService.js` — `fetchBillingUsage`, `triggerBillingSync`, `createBillingCheckout` (404/503-safe, defensive field normalization).
- `src/services/rolesService.js` — `fetchPermissionCatalog`, `fetchRoles`, `createRole`, `updateRole`, `deleteRole`, `updateUserFeatureFlags`.
- `src/services/telemetryService.js` — `fetchTenantTelemetry` (404-safe for `GET /api/tenant/telemetry`).

### Components & 5 Enterprise USPs
1. `src/components/SecurityEventFeed.jsx` — **USP #1:** Live stream of blocked `403` / `429` security events with `ALL`/`403`/`429` filter pills and `refreshTrigger`.
2. `src/components/NoisyNeighborLab.jsx` — **USP #2:** Side-by-side rate-limit burst tester using `runRawProbe` + header passthrough (`X-RateLimit-*`, `X-TenantOS-Quota-Percent`, `Retry-After`) and sibling tenant `200 OK` verification.
3. `src/components/PoolTelemetryCard.jsx` — **USP #3:** Cached Mongoose connection pools, hit meters, connection states, and idle eviction TTL countdowns (`variant="light" | "dark"`).
4. `src/components/CommandPalette.jsx` — **USP #4:** Global `Ctrl+K` / `Cmd+K` accessible navigation palette filtered by RBAC permissions (also triggered via `'tenantos:open-palette'`).
5. `src/components/ThemeSandboxCard.jsx` — **USP #5:** Local live white-label CSS variable + dynamic SVG favicon preview sandbox with reset button (never mutates MongoDB).
6. `src/components/UsageChart.jsx` — Responsive pure inline SVG hourly API usage bar chart with hover tooltips and synced/pending indicator dots.
7. `src/components/RoleEditorModal.jsx` — Dynamic create/edit role modal driven by `GET /api/roles/permissions` resource/action matrix checkboxes.

## Backwards-Compatibility Contracts

### 1. CSS Variables (`src/styles/theme.css`)
Core variables preserved and dynamically updated by `ThemeWrapper.jsx`:
- `--brand-primary`, `--brand-secondary`, `--brand-bg`, `--brand-surface`, `--brand-text`, `--brand-muted`, `--brand-border`
- Derived tokens: `--brand-primary-rgb`, `--brand-primary-dark`, `--brand-primary-soft`, `--brand-primary-border`, `--brand-gradient`, `--brand-glow`

### 2. Subdomain Utilities (`src/utils/subdomain.js`)
- `getSubdomain`, `getSubdomainFromHost` (alias), `isMainDomain`, `buildTenantUrl`, `getTenantApiBaseUrl`

### 3. RBAC Matrix (`src/utils/permissions.js`)
- Flat `PERMISSIONS` keys preserved: `VIEW_DASHBOARD`, `MANAGE_ROLES`, `INVITE_USERS`, `EDIT_BILLING`, `TOGGLE_FEATURES`
- Granular project keys: `PROJECTS_READ`, `PROJECTS_CREATE`, `PROJECTS_UPDATE`, `PROJECTS_DELETE`
- `ROLE_PERMISSIONS`, `AVAILABLE_ROLES`, `normalizeRole`, `getPermissionsForRole`, `roleHasPermission`, `getRoleLabel`, `getRoleBadgeTone`, `DEMO_ACCOUNTS`, `DEMO_WORKSPACES`, `DEMO_PASSWORD`

### 4. API Client (`src/services/api.js`) & `tenantService.js`
- All 8 exports in `api.js` preserved verbatim.
- `runRawProbe` in `tenantService.js` additionally includes `headers` (additively — existing properties untouched).

### 5. Routes (`src/App.jsx`)
- `/`, `/login`, `/dashboard`, `/projects`, `/security-lab`, `/roles`, `/billing`, `/settings`.
