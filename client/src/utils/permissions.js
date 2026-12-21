export const PERMISSIONS = {
  VIEW_DASHBOARD: 'view_dashboard',
  MANAGE_ROLES: 'manage_roles',
  INVITE_USERS: 'invite_users',
  EDIT_BILLING: 'edit_billing',
  TOGGLE_FEATURES: 'toggle_features',
};

export const ROLE_PERMISSIONS = {
  Admin: [
    PERMISSIONS.VIEW_DASHBOARD,
    PERMISSIONS.MANAGE_ROLES,
    PERMISSIONS.INVITE_USERS,
    PERMISSIONS.EDIT_BILLING,
    PERMISSIONS.TOGGLE_FEATURES,
  ],
  Manager: [
    PERMISSIONS.VIEW_DASHBOARD,
    PERMISSIONS.INVITE_USERS,
    PERMISSIONS.TOGGLE_FEATURES,
  ],
  Viewer: [PERMISSIONS.VIEW_DASHBOARD],
};

export const AVAILABLE_ROLES = ['Admin', 'Manager', 'Viewer'];

export const getPermissionsForRole = (role) => ROLE_PERMISSIONS[role] || [];