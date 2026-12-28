export const WILDCARD = '*';

export const RESOURCES = {
    DASHBOARD: 'dashboard',
    PROJECTS: 'projects',
    ROLES: 'roles',
    USERS: 'users',
    FEATURES: 'features',
    BILLING: 'billing',
};

export const ACTIONS = {
    READ: 'read',
    CREATE: 'create',
    UPDATE: 'update',
    DELETE: 'delete',
    INVITE: 'invite',
    MANAGE: 'manage',
    TOGGLE: 'toggle',
    EDIT: 'edit',
};

export const ALL_RESOURCES = Object.values(RESOURCES);
export const ALL_ACTIONS = Object.values(ACTIONS);
export const ALLOWED_RESOURCES = [...ALL_RESOURCES, WILDCARD];
export const ALLOWED_ACTIONS = [...ALL_ACTIONS, WILDCARD];

// Matches client/src/services/rbacService.js & RoleManagement.jsx flag keys
export const VALID_FEATURE_FLAGS = ['betaDashboard', 'billingAccess'];

// Maps frontend-feature flat permission keys -> backend (resource, action)
export const FRONTEND_PERMISSION_MAP = {
    view_dashboard: { resource: RESOURCES.DASHBOARD, action: ACTIONS.READ },
    manage_roles: { resource: RESOURCES.ROLES, action: ACTIONS.MANAGE },
    invite_users: { resource: RESOURCES.USERS, action: ACTIONS.INVITE },
    edit_billing: { resource: RESOURCES.BILLING, action: ACTIONS.EDIT },
    toggle_features: { resource: RESOURCES.FEATURES, action: ACTIONS.TOGGLE },
};

// Keeps Week 2 seeded "member" accounts working seamlessly alongside Week 3 roles
export const LEGACY_ROLE_ALIASES = {
    member: 'manager',
};

export const SYSTEM_ROLE_TEMPLATES = {
    owner: {
        name: 'Owner',
        slug: 'owner',
        description: 'Full unrestricted access across the tenant workspace',
        isSystem: true,
        permissions: [{ resource: WILDCARD, actions: [WILDCARD] }],
    },
    admin: {
        name: 'Admin',
        slug: 'admin',
        description: 'Manage users, roles, projects, feature flags, and billing',
        isSystem: true,
        permissions: [
            { resource: RESOURCES.DASHBOARD, actions: [ACTIONS.READ] },
            {
                resource: RESOURCES.PROJECTS,
                actions: [ACTIONS.READ, ACTIONS.CREATE, ACTIONS.UPDATE, ACTIONS.DELETE],
            },
            { resource: RESOURCES.ROLES, actions: [ACTIONS.READ, ACTIONS.MANAGE] },
            { resource: RESOURCES.USERS, actions: [ACTIONS.READ, ACTIONS.INVITE, ACTIONS.UPDATE] },
            { resource: RESOURCES.FEATURES, actions: [ACTIONS.READ, ACTIONS.TOGGLE] },
            { resource: RESOURCES.BILLING, actions: [ACTIONS.READ, ACTIONS.EDIT] },
        ],
    },
    manager: {
        name: 'Manager',
        slug: 'manager',
        description: 'Create/update projects, invite users, and toggle feature flags',
        isSystem: true,
        permissions: [
            { resource: RESOURCES.DASHBOARD, actions: [ACTIONS.READ] },
            { resource: RESOURCES.PROJECTS, actions: [ACTIONS.READ, ACTIONS.CREATE, ACTIONS.UPDATE] },
            { resource: RESOURCES.USERS, actions: [ACTIONS.READ, ACTIONS.INVITE] },
            { resource: RESOURCES.FEATURES, actions: [ACTIONS.READ, ACTIONS.TOGGLE] },
        ],
    },
    viewer: {
        name: 'Viewer',
        slug: 'viewer',
        description: 'Read-only access to the dashboard and tenant projects',
        isSystem: true,
        permissions: [
            { resource: RESOURCES.DASHBOARD, actions: [ACTIONS.READ] },
            { resource: RESOURCES.PROJECTS, actions: [ACTIONS.READ] },
        ],
    },
};

export const normalizeRoleSlug = (role = '') => {
    const cleaned = String(role).trim().toLowerCase();
    return LEGACY_ROLE_ALIASES[cleaned] || cleaned;
};

export const hasPermission = (permissions = [], action, resource) => {
    if (!Array.isArray(permissions)) return false;
    const reqAction = String(action || '').trim().toLowerCase();
    const reqResource = String(resource || '').trim().toLowerCase();

    return permissions.some((entry) => {
        if (!entry || !Array.isArray(entry.actions)) return false;
        const resourceMatch = entry.resource === WILDCARD || entry.resource === reqResource;
        const actionMatch = entry.actions.includes(WILDCARD) || entry.actions.includes(reqAction);
        return resourceMatch && actionMatch;
    });
};

export const toFrontendPermissions = (permissions = []) =>
    Object.entries(FRONTEND_PERMISSION_MAP)
        .filter(([, { resource, action }]) => hasPermission(permissions, action, resource))
        .map(([key]) => key);

export const validatePermissions = (permissions) => {
    if (!Array.isArray(permissions)) {
        return { valid: false, message: 'permissions must be an array' };
    }

    for (const entry of permissions) {
        const resource = String(entry?.resource || '').trim().toLowerCase();
        if (!ALLOWED_RESOURCES.includes(resource)) {
            return {
                valid: false,
                message: `Invalid resource '${entry?.resource}'. Allowed: ${ALLOWED_RESOURCES.join(', ')}`,
            };
        }

        if (!Array.isArray(entry?.actions) || entry.actions.length === 0) {
            return {
                valid: false,
                message: `actions for resource '${resource}' must be a non-empty array`,
            };
        }

        for (const rawAction of entry.actions) {
            const action = String(rawAction || '').trim().toLowerCase();
            if (!ALLOWED_ACTIONS.includes(action)) {
                return {
                    valid: false,
                    message: `Invalid action '${rawAction}' for resource '${resource}'. Allowed: ${ALLOWED_ACTIONS.join(', ')}`,
                };
            }
        }
    }

    return { valid: true };
};