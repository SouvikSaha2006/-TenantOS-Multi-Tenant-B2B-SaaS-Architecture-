import { getRoleModel } from '../models/tenant/Role.model.js';
import {
    ALL_ACTIONS,
    ALL_RESOURCES,
    SYSTEM_ROLE_TEMPLATES,
    WILDCARD,
    hasPermission,
    normalizeRoleSlug,
    toFrontendPermissions,
} from '../config/permissions.js';

export const expandPermissions = (permissionMatrix = []) => {
    const keys = new Set(toFrontendPermissions(permissionMatrix));

    for (const entry of permissionMatrix) {
        if (!entry || !Array.isArray(entry.actions)) continue;

        const isWildcardResource = entry.resource === WILDCARD;
        const isWildcardAction = entry.actions.includes(WILDCARD);

        if (isWildcardResource && isWildcardAction) {
            keys.add(`${WILDCARD}:${WILDCARD}`);
            // Also include explicit valid keys so frontend checks (e.g. 'projects:delete') work directly
            for (const tpl of SYSTEM_ROLE_TEMPLATES.admin.permissions) {
                for (const action of tpl.actions) {
                    keys.add(`${tpl.resource}:${action}`);
                }
            }
            continue;
        }

        const resources = isWildcardResource ? ALL_RESOURCES : [entry.resource];
        const actions = isWildcardAction ? ALL_ACTIONS : entry.actions;

        for (const resource of resources) {
            for (const action of actions) {
                keys.add(`${resource}:${action}`);
            }
        }
    }

    return Array.from(keys);
};

// Looks up the user's dynamic Role inside req.tenantDb (falls back to system templates before Commit 3 seeding)
export const resolveUserAccess = async (tenantDb, user) => {
    const roleSlug = normalizeRoleSlug(user?.role || '');
    const Role = getRoleModel(tenantDb);

    let roleDoc = null;

    if (user?.roleRef) {
        roleDoc = await Role.findById(user.roleRef).lean();
    } else if (roleSlug) {
        roleDoc = await Role.findOne({ slug: roleSlug }).lean();
    }

    // Only fall back to built-in template when no roleRef was deleted (keeps Week 2 DBs working pre-reseed)
    const fallbackTemplate = !user?.roleRef ? SYSTEM_ROLE_TEMPLATES[roleSlug] || null : null;
    const effectiveRole = roleDoc || fallbackTemplate;

    const permissionMatrix = Array.isArray(effectiveRole?.permissions)
        ? effectiveRole.permissions
        : [];

    return {
        roleSlug: effectiveRole?.slug || roleSlug,
        roleName: effectiveRole?.name || roleSlug || 'Unknown',
        permissionMatrix,
        permissions: expandPermissions(permissionMatrix),
    };
};

// Dynamic Subject -> Action -> Resource permission guard
export const authorizePermission = (action, resource) => {
    return async (req, res, next) => {
        try {
            if (!req.user) {
                return res.status(401).json({
                    success: false,
                    message: 'Authentication required before permission authorization',
                });
            }

            let matrix = req.user.permissionMatrix;

            if (!Array.isArray(matrix)) {
                if (!req.tenantDb) {
                    return res.status(400).json({
                        success: false,
                        message: 'Tenant database connection is required for permission check',
                    });
                }
                const access = await resolveUserAccess(req.tenantDb, req.user);
                matrix = access.permissionMatrix;
                req.user.permissionMatrix = matrix;
                req.user.permissions = access.permissions;
                req.user.roleSlug = access.roleSlug;
                req.user.roleName = access.roleName;
            }

            if (!hasPermission(matrix, action, resource)) {
                return res.status(403).json({
                    success: false,
                    message: `Access denied: missing permission '${action}:${resource}' for role '${req.user.role}'`,
                });
            }

            return next();
        } catch (error) {
            return next(error);
        }
    };
};

// Per-user feature-flag guard (reusable for Week 4 beta/billing routes)
export const requireFeatureFlag = (flagKey) => {
    return (req, res, next) => {
        if (!req.user) {
            return res.status(401).json({
                success: false,
                message: 'Authentication required before feature-flag check',
            });
        }

        if (!req.user.featureFlags?.[flagKey]) {
            return res.status(403).json({
                success: false,
                message: `Access denied: feature flag '${flagKey}' is disabled for this user`,
            });
        }

        return next();
    };
};

// Kept for backward compatibility (now normalizes legacy aliases like member -> manager)
export const authorizeRoles = (...allowedRoles) => {
    const normalizedAllowed = allowedRoles.map((r) => normalizeRoleSlug(r));

    return (req, res, next) => {
        if (!req.user || !req.user.role) {
            return res.status(401).json({
                success: false,
                message: 'Authentication required before role authorization',
            });
        }

        const userSlug = normalizeRoleSlug(req.user.role);
        if (!normalizedAllowed.includes(userSlug)) {
            return res.status(403).json({
                success: false,
                message: `Access denied: role '${req.user.role}' is not permitted to perform this action`,
            });
        }

        return next();
    };
};

export default authorizeRoles;