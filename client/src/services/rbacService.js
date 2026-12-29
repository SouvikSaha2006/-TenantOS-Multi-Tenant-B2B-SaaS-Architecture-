import { apiFetch } from './api';

/**
 * Optional backend-feature / Week 3-4 integration adapter.
 * Every call hits the live API with zero hardcoded mock arrays.
 * Callers should handle HTTP 404 gracefully when /api/rbac or /api/settings
 * is not mounted on the active backend branch (e.g. backend-core).
 */

/**
 * GET /api/rbac/users
 * Returns tenant user directory when backend-feature is mounted.
 */
export async function fetchRbacUsers() {
  const res = await apiFetch('/rbac/users', { method: 'GET' });
  return Array.isArray(res?.data) ? res.data : Array.isArray(res) ? res : [];
}

/**
 * POST /api/rbac/invite
 * Invites a new member with the given email and role.
 */
export async function inviteRbacUser({ email, name, role }) {
  return apiFetch('/rbac/invite', {
    method: 'POST',
    body: { email, name, role },
  });
}

/**
 * PATCH /api/rbac/users/:id/role
 * Updates a user's RBAC role inside the active tenant database.
 */
export async function updateRbacUserRole(userId, role) {
  return apiFetch(`/rbac/users/${encodeURIComponent(userId)}/role`, {
    method: 'PATCH',
    body: { role },
  });
}

/**
 * PATCH /api/settings/branding
 * Updates tenant branding (primaryColor, secondaryColor, logoUrl, faviconUrl).
 */
export async function updateTenantBranding(branding) {
  return apiFetch('/settings/branding', {
    method: 'PATCH',
    body: branding,
  });
}

/**
 * GET /api/settings/audit-logs?limit=50
 * Retrieves tenant-scoped security audit logs when mounted.
 */
export async function fetchAuditLogs(limit = 50) {
  const res = await apiFetch(`/settings/audit-logs?limit=${encodeURIComponent(limit)}`, {
    method: 'GET',
  });
  return Array.isArray(res?.data) ? res.data : Array.isArray(res) ? res : [];
}

/**
 * POST /api/tenant/onboard
 * Onboards a new tenant workspace via backend-feature when mounted.
 */
export async function onboardTenant(payload) {
  return apiFetch('/tenant/onboard', {
    method: 'POST',
    body: payload,
    subdomain: null,
    skipAuth: true,
  });
}
