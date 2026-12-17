# TenantOS — Week 1 API Contract

- **Base URL (Local Dev):** `http://<subdomain>.localhost:5000`
- **Dev Header Fallback (Postman / Thunder Client):** `x-tenant-subdomain: <subdomain>`

---

## 1. Health Check
- **Endpoint:** `GET /api/health`
- **Tenant Subdomain Required:** No
- **Success Response (`200 OK`):**

```json
{
  "status": "ok",
  "service": "TenantOS Backend",
  "timestamp": "2026-12-17T16:45:00.000Z"
}
```

---

## 2. Resolve Tenant Context & Branding
Used by the React frontend on load to identify the tenant from `window.location.host` and apply white-label branding.

- **Endpoint:** `GET /api/tenant/context`
- **Tenant Subdomain Required:** Yes (e.g., `http://company-a.localhost:5000/api/tenant/context`)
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

- **Error Responses:**
  - `400 Bad Request` — Missing or invalid subdomain
  - `404 Not Found` — Subdomain does not match any tenant in Master DB
  - `403 Forbidden` — Tenant exists but status is `suspended` or `pending`