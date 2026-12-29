# TenantOS Client (React + Vite)

Multi-tenant white-label B2B SaaS frontend living inside `client/` on the `frontend-core` branch.

## Setup

```bash
cd client
npm install
npm run dev
```

Make sure the TenantOS backend (`server/`) is running on port `5000`:

```bash
cd server
npm run dev
```

## Demo URLs

- **Control Plane Hub:** http://localhost:5173
- **Company A (Blue `#2563EB` / `tenantos_company_a`):** http://company-a.localhost:5173
- **Company B (Emerald `#10B981` / `tenantos_company_b`):** http://company-b.localhost:5173
- **404 Unknown Tenant Test:** http://unknown-corp.localhost:5173

## Seeded Accounts (Password: `password123`)

**Company A (`company-a`):**
- `alice@companya.com` (`owner`)
- `admin@companya.com` (`admin`)
- `member@companya.com` (`member`)
- `bob@companya.com` (`viewer`)

**Company B (`company-b`):**
- `brian@companyb.com` (`owner`)
- `admin@companyb.com` (`admin`)
- `viewer@companyb.com` (`viewer`)

## Production Build

```bash
cd client
npm run build
```

See [HANDOFF.md](./HANDOFF.md) for `frontend-feature` integration contracts.
