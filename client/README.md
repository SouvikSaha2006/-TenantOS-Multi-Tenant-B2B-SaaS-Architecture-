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
- **Crestline Cloud (Blue `#2563EB` / `tenantos_crestline`):** http://crestline.localhost:5173
- **Verdant Labs (Emerald `#10B981` / `tenantos_verdant`):** http://verdant.localhost:5173
- **404 Unknown Tenant Test:** http://unknown-corp.localhost:5173

## Seeded Accounts (Password: `password123`)

**Crestline Cloud (`crestline`):**
- `souvik@crestline.io` (`owner`)
- `syentika@crestline.io` (`admin`)
- `divya@crestline.io` (`member`)
- `viewer@crestline.io` (`viewer`)

**Verdant Labs (`verdant`):**
- `syentika@verdantlabs.io` (`owner`)
- `divya@verdantlabs.io` (`admin`)
- `souvik@verdantlabs.io` (`viewer`)

## Production Build

```bash
cd client
npm run build
```

See [HANDOFF.md](./HANDOFF.md) for `frontend-feature` integration contracts.
