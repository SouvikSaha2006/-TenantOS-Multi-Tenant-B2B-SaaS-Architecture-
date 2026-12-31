import { apiFetch } from './api';

export async function fetchPermissionCatalog() {
  const res = await apiFetch('/roles/permissions', { method: 'GET' });
  const data = res?.data ?? res ?? {};
  return {
    resources: Array.isArray(data.resources) ? data.resources : [],
    actions: Array.isArray(data.actions) ? data.actions : ['read', 'create', 'update', 'delete'],
    wildcard: data.wildcard || '*:*',
    featureFlags: Array.isArray(data.featureFlags)
      ? data.featureFlags
      : ['betaDashboard', 'billingAccess'],
  };
}

export async function fetchRoles() {
  const res = await apiFetch('/roles', { method: 'GET' });
  const data = res?.data ?? res ?? [];
  if (Array.isArray(data)) return data;
  if (Array.isArray(data.roles)) return data.roles;
  if (Array.isArray(data.items)) return data.items;
  return [];
}

export async function createRole(payload) {
  const res = await apiFetch('/roles', {
    method: 'POST',
    body: payload,
  });
  return res?.data ?? res;
}

export async function updateRole(roleId, payload) {
  const res = await apiFetch(`/roles/${encodeURIComponent(roleId)}`, {
    method: 'PATCH',
    body: payload,
  });
  return res?.data ?? res;
}

export async function deleteRole(roleId) {
  const res = await apiFetch(`/roles/${encodeURIComponent(roleId)}`, {
    method: 'DELETE',
  });
  return res?.data ?? res;
}

export async function updateUserFeatureFlags(userId, flags) {
  const res = await apiFetch(`/roles/users/${encodeURIComponent(userId)}/flags`, {
    method: 'PATCH',
    body: flags,
  });
  return res?.data ?? res;
}
