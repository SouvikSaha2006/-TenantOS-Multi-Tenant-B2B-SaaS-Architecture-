/**
 * Unified RBAC permission matrix aligned with backend-core and frontend-feature.
 * Supports: owner, admin, manager, member (equivalent to manager), viewer.
 */

export const PERMISSIONS = {
  // Backwards-compatible flat keys for frontend-feature
  VIEW_DASHBOARD: 'view_dashboard',
  MANAGE_ROLES: 'manage_roles',
  INVITE_USERS: 'invite_users',
  EDIT_BILLING: 'edit_billing',
  TOGGLE_FEATURES: 'toggle_features',

  // Granular backend-core project permissions
  PROJECTS_READ: 'projects:read',
  PROJECTS_CREATE: 'projects:create',
  PROJECTS_UPDATE: 'projects:update',
  PROJECTS_DELETE: 'projects:delete',
};

const MANAGER_PERMS = [
  PERMISSIONS.VIEW_DASHBOARD,
  PERMISSIONS.INVITE_USERS,
  PERMISSIONS.PROJECTS_READ,
  PERMISSIONS.PROJECTS_CREATE,
  PERMISSIONS.PROJECTS_UPDATE,
];

const ADMIN_PERMS = [
  PERMISSIONS.VIEW_DASHBOARD,
  PERMISSIONS.MANAGE_ROLES,
  PERMISSIONS.INVITE_USERS,
  PERMISSIONS.EDIT_BILLING,
  PERMISSIONS.TOGGLE_FEATURES,
  PERMISSIONS.PROJECTS_READ,
  PERMISSIONS.PROJECTS_CREATE,
  PERMISSIONS.PROJECTS_UPDATE,
  PERMISSIONS.PROJECTS_DELETE,
];

export const ROLE_PERMISSIONS = {
  owner: ADMIN_PERMS,
  admin: ADMIN_PERMS,
  manager: MANAGER_PERMS,
  member: MANAGER_PERMS,
  viewer: [PERMISSIONS.VIEW_DASHBOARD, PERMISSIONS.PROJECTS_READ],
};

export const AVAILABLE_ROLES = ['owner', 'admin', 'manager', 'member', 'viewer'];

export function normalizeRole(role) {
  return String(role || 'viewer').trim().toLowerCase();
}

export function getPermissionsForRole(role) {
  const key = normalizeRole(role);
  return ROLE_PERMISSIONS[key] || ROLE_PERMISSIONS.viewer;
}

export function roleHasPermission(role, permission) {
  if (!permission) return true;
  return getPermissionsForRole(role).includes(permission);
}

export function getRoleLabel(role) {
  const key = normalizeRole(role);
  const labels = {
    owner: 'Owner',
    admin: 'Admin',
    manager: 'Manager',
    member: 'Member',
    viewer: 'Viewer',
  };
  return labels[key] || key.charAt(0).toUpperCase() + key.slice(1);
}

export function getRoleBadgeTone(role) {
  const key = normalizeRole(role);
  switch (key) {
    case 'owner':
      return 'brand';
    case 'admin':
      return 'info';
    case 'manager':
    case 'member':
      return 'success';
    case 'viewer':
    default:
      return 'neutral';
  }
}

/**
 * Exact seeded workspaces & accounts from server/src/scripts/seedTenants.js
 * Used purely for UI quick-fill chips and workspace hub launch cards (never for auth bypass).
 */
export const DEMO_WORKSPACES = [
  {
    name: 'Crestline Cloud',
    subdomain: 'crestline',
    dbName: 'tenantos_crestline',
    plan: 'Pro',
    primaryColor: '#2563EB',
    secondaryColor: '#1E293B',
    tagline: 'Enterprise Blue white-label cloud infrastructure workspace with isolated MongoDB pooling.',
  },
  {
    name: 'Verdant Labs',
    subdomain: 'verdant',
    dbName: 'tenantos_verdant',
    plan: 'Enterprise',
    primaryColor: '#10B981',
    secondaryColor: '#064E3B',
    tagline: 'Emerald Green white-label telemetry & partner labs workspace on the exact same React bundle.',
  },
];

export const DEMO_ACCOUNTS = {
  crestline: [
    { name: 'Souvik', email: 'souvik@crestline.io', role: 'owner', password: 'password123' },
    { name: 'Syentika', email: 'syentika@crestline.io', role: 'admin', password: 'password123' },
    { name: 'Divya', email: 'divya@crestline.io', role: 'member', password: 'password123' },
    { name: 'Guest Viewer', email: 'viewer@crestline.io', role: 'viewer', password: 'password123' },
  ],
  verdant: [
    { name: 'Syentika', email: 'syentika@verdantlabs.io', role: 'owner', password: 'password123' },
    { name: 'Divya', email: 'divya@verdantlabs.io', role: 'admin', password: 'password123' },
    { name: 'Souvik', email: 'souvik@verdantlabs.io', role: 'viewer', password: 'password123' },
  ],
};

export const DEMO_PASSWORD = 'password123';
