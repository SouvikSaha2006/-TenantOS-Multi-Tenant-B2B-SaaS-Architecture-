# TenantOS — API Contract (Weeks 1 & 2)

- **Base URL (Local Dev):** `http://<subdomain>.localhost:5000`
- **Dev Header Fallback (PowerShell / Postman / Thunder Client):** `x-tenant-subdomain: <subdomain>`
- **Auth Header (Protected Routes):** `Authorization: Bearer <jwt_token>`

---

## 1. Health Check
- **Endpoint:** `GET /api/health`
- **Tenant Subdomain Required:** No
- **Success Response (`200 OK`):**

```json
{
  "status": "ok",
  "service": "TenantOS Backend",
  "timestamp": "2026-12-23T13:30:00.000Z"
}
```

---

## 2. Tenant Context & Branding
Used by the frontend on load to identify the tenant from `window.location.host` and apply white-label branding.

- **Endpoint:** `GET /api/tenant/context`
- **Tenant Subdomain Required:** Yes
- **Success Response (`200 OK`):**

```json
{
  "success": true,
  "data": {
    "id": "6761...",
    "name": "Company A",
    "subdomain": "company-a",
    "status": "active",
    "branding": {
      "primaryColor": "#2563EB",
      "secondaryColor": "#1E293B",
      "logoUrl": "[https://placehold.co/180x48/2563EB/FFFFFF?text=Company+A](https://placehold.co/180x48/2563EB/FFFFFF?text=Company+A)",
      "faviconUrl": ""
    }
  }
}
```

- **Errors:** `400` (missing subdomain), `404` (tenant not found), `403` (tenant suspended/pending)

---

## 3. Tenant-Scoped Authentication
All auth endpoints run strictly against the resolved tenant's isolated MongoDB database (`req.tenantDb`). JWT payloads embed `sub`, `tenantId`, `subdomain`, and `role`.

### Register User
- **Endpoint:** `POST /api/auth/register`
- **Body:**
```json
{
  "name": "Alice Owner",
  "email": "alice@companya.com",
  "password": "password123",
  "role": "owner"
}
```
- **Success Response (`201 Created`):** Returns `{ success: true, data: { token, user, tenant } }`

### Login
- **Endpoint:** `POST /api/auth/login`
- **Body:**
```json
{
  "email": "alice@companya.com",
  "password": "password123"
}
```
- **Success Response (`200 OK`):** Returns `{ success: true, data: { token, user, tenant } }`

### Current User Profile
- **Endpoint:** `GET /api/auth/me`
- **Auth Required:** Yes (`Bearer <token>`)
- **Cross-Tenant Guard:** Replaying a token from `company-a` on `company-b` returns **`403 Forbidden`** (`Cross-tenant access denied: token does not belong to this tenant`).

---

## 4. Tenant-Isolated Projects (RBAC Protected)
All routes require `tenantResolver` + `authenticate` + `authorizeRoles(...)`.

| Method | Endpoint | Allowed Roles | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/projects` | `owner`, `admin`, `member`, `viewer` | List projects in current tenant (optional `?status=active`) |
| `GET` | `/api/projects/:id` | `owner`, `admin`, `member`, `viewer` | Get a single project by ID |
| `POST` | `/api/projects` | `owner`, `admin`, `member` | Create a new project (`viewer` gets `403`) |
| `PATCH` | `/api/projects/:id` | `owner`, `admin`, `member` | Update project name, description, or status |
| `DELETE` | `/api/projects/:id` | `owner`, `admin` | Delete a project (`member` & `viewer` get `403`) |

### Create Project Body (`POST /api/projects`)
```json
{
  "name": "Alpha Cloud Migration",
  "description": "Company A enterprise infrastructure rollout",
  "status": "active"
}
```

---

## 5. Mid-Review Seeded Demo Credentials
Run `npm run seed:master` then `npm run seed:tenants` inside `server/`. Default password for all demo accounts: **`password123`**.

| Tenant Subdomain | Database Name | Demo Accounts |
| :--- | :--- | :--- |
| `company-a` | `tenantos_company_a` | `alice@companya.com` (`owner`), `admin@companya.com` (`admin`), `member@companya.com` (`member`), `bob@companya.com` (`viewer`) |
| `company-b` | `tenantos_company_b` | `brian@companyb.com` (`owner`), `admin@companyb.com` (`admin`), `viewer@companyb.com` (`viewer`) |