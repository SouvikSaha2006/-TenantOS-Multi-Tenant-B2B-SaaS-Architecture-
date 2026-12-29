# Frontend Core → Frontend Feature Integration Handoff

This guide documents the shared contracts exported from `client/` on the `frontend-core` branch so `frontend-feature` can merge Week 3 Role Management, Feature Flags, and Week 4 Stripe Metered Billing cleanly without breaking core infrastructure.

## Folder & Dependency Lock
- All frontend code lives strictly inside `client/` (matching `frontend-feature`).
- `client/package.json` uses **zero extra packages**:
  - `react@^18.3.1`, `react-dom@^18.3.1`, `react-router-dom@^6.26.2`, `styled-components@^6.1.13`
  - `@vitejs/plugin-react@^4.3.1`, `vite@^5.4.12`
- Icons and charts are inline SVG inside `src/components/Icons.jsx` and `src/pages/Dashboard.jsx`.

## Backwards-Compatibility Contracts

### 1. CSS Variables (`src/styles/theme.css`)
Core variables preserved and dynamically updated by `ThemeWrapper.jsx`:
- `--brand-primary`, `--brand-secondary`, `--brand-bg`, `--brand-surface`, `--brand-text`, `--brand-muted`, `--brand-border`
- Derived tokens: `--brand-primary-rgb`, `--brand-primary-dark`, `--brand-primary-soft`, `--brand-primary-border`, `--brand-gradient`, `--brand-glow`

### 2. Subdomain Utilities (`src/utils/subdomain.js`)
- `getSubdomain(host?)`
- `getSubdomainFromHost(host?)` (alias to `getSubdomain`)
- `isMainDomain(host?)`
- `buildTenantUrl(subdomain, path?)`
- `getTenantApiBaseUrl(subdomain?)`

### 3. RBAC Matrix (`src/utils/permissions.js`)
- Flat `PERMISSIONS` keys preserved: `VIEW_DASHBOARD`, `MANAGE_ROLES`, `INVITE_USERS`, `EDIT_BILLING`, `TOGGLE_FEATURES`
- Granular project keys added: `PROJECTS_READ`, `PROJECTS_CREATE`, `PROJECTS_UPDATE`, `PROJECTS_DELETE`
- `ROLE_PERMISSIONS`, `AVAILABLE_ROLES`, `getPermissionsForRole`, `getRoleLabel`, `getRoleBadgeTone`, `DEMO_ACCOUNTS`, `DEMO_WORKSPACES`
- `member` maps equivalent to `manager`.

### 4. API Client (`src/services/api.js`)
- Exports `getApiBaseUrl`, `apiFetch`, `ApiError`, `getStoredToken`, `setStoredToken`, `clearStoredToken`
- Tokens are stored per subdomain (`tenantos_token_${subdomain || 'root'}`).
- `apiFetch` safely destructures custom options (`subdomain`, `token`, `skipAuth`) before calling native `fetch()`.

### 5. Contexts
- `useTenant()` → `{ tenant, subdomain, isMainDomain, loading, error, errorCode, refreshTenant }`
- `useAuth()` → `{ user, token, tokenPayload, authLoading, isAuthenticated, login, register, logout, hasPermission }`

### 6. Components & Route Slots
- `<ProtectedElement permission={...} fallback={null}>`
- `<ProtectedRoute permission={...}>`
- `<FeatureToggle checked onChange label disabled={false} />`
- `src/services/rbacService.js` wraps optional `/api/rbac/*` and `/api/settings/*` endpoints cleanly (404-safe).

## Extending Week 3 & Week 4
1. **Role Management (`src/pages/RoleManagement.jsx`)**: Automatically renders the live user directory and inline role reassignment dropdown when `GET /api/rbac/users` is mounted.
2. **Billing (`src/pages/Billing.jsx`)**: Replace the pending preview shell with Stripe Checkout / Customer Portal calls once Week 4 backend endpoints are live.
3. **Settings (`src/pages/Settings.jsx`)**: Wired to optional `PATCH /api/settings/branding` and `GET /api/settings/audit-logs?limit=50`.
