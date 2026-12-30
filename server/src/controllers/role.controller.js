import mongoose from 'mongoose';
import { getRoleModel } from '../models/tenant/Role.model.js';
import { getUserModel } from '../models/tenant/User.model.js';
import {
    ALL_ACTIONS,
    ALL_RESOURCES,
    LEGACY_ROLE_ALIASES,
    VALID_FEATURE_FLAGS,
    WILDCARD,
    normalizeRoleSlug,
    toFrontendPermissions,
    validatePermissions,
} from '../config/permissions.js';

const SLUG_REGEX = /^[a-z0-9-]+$/;

const buildSlug = (value = '') =>
    String(value)
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');

const normalizePermissions = (permissions = []) => {
    const merged = new Map();

    for (const entry of permissions) {
        const resource = String(entry.resource).trim().toLowerCase();
        if (!merged.has(resource)) {
            merged.set(resource, new Set());
        }
        const actionSet = merged.get(resource);
        for (const rawAction of entry.actions) {
            actionSet.add(String(rawAction).trim().toLowerCase());
        }
    }

    return Array.from(merged.entries()).map(([resource, actions]) => ({
        resource,
        actions: Array.from(actions),
    }));
};

const formatRoleResponse = (roleDoc, assignedUsersCount = 0) => ({
    id: roleDoc._id,
    name: roleDoc.name,
    slug: roleDoc.slug,
    description: roleDoc.description || '',
    isSystem: Boolean(roleDoc.isSystem),
    permissions: roleDoc.permissions || [],
    frontendPermissions: toFrontendPermissions(roleDoc.permissions || []),
    assignedUsersCount,
    createdAt: roleDoc.createdAt,
    updatedAt: roleDoc.updatedAt,
});

// GET /api/roles/permissions
export const getPermissionCatalog = (req, res) => {
    return res.status(200).json({
        success: true,
        data: {
            resources: ALL_RESOURCES,
            actions: ALL_ACTIONS,
            wildcard: WILDCARD,
            featureFlags: VALID_FEATURE_FLAGS,
        },
    });
};

// GET /api/roles
export const listRoles = async (req, res, next) => {
    try {
        const Role = getRoleModel(req.tenantDb);
        const User = getUserModel(req.tenantDb);

        const [roles, users] = await Promise.all([
            Role.find().sort({ isSystem: -1, createdAt: 1 }).lean(),
            User.find({}, 'role roleRef').lean(),
        ]);

        const countsByRoleId = new Map();
        const roleIdBySlug = new Map(roles.map((r) => [r.slug, String(r._id)]));

        for (const u of users) {
            const key = u.roleRef
                ? String(u.roleRef)
                : roleIdBySlug.get(normalizeRoleSlug(u.role));
            if (key) {
                countsByRoleId.set(key, (countsByRoleId.get(key) || 0) + 1);
            }
        }

        const data = roles.map((role) =>
            formatRoleResponse(role, countsByRoleId.get(String(role._id)) || 0)
        );

        return res.status(200).json({
            success: true,
            count: data.length,
            data,
        });
    } catch (error) {
        return next(error);
    }
};

// POST /api/roles
export const createRole = async (req, res, next) => {
    try {
        const { name, slug, description, permissions } = req.body || {};

        if (!name || !String(name).trim()) {
            return res.status(400).json({
                success: false,
                message: 'Role name is required',
            });
        }

        const resolvedSlug = buildSlug(slug || name);
        if (!resolvedSlug || !SLUG_REGEX.test(resolvedSlug)) {
            return res.status(400).json({
                success: false,
                message: 'Role slug must contain only lowercase letters, numbers, and hyphens',
            });
        }

        if (LEGACY_ROLE_ALIASES[resolvedSlug]) {
            return res.status(400).json({
                success: false,
                message: `Role slug '${resolvedSlug}' is reserved as an alias for '${LEGACY_ROLE_ALIASES[resolvedSlug]}'`,
            });
        }

        const permInput = permissions !== undefined ? permissions : [];
        const check = validatePermissions(permInput);
        if (!check.valid) {
            return res.status(400).json({
                success: false,
                message: check.message,
            });
        }

        const Role = getRoleModel(req.tenantDb);
        const existing = await Role.findOne({ slug: resolvedSlug });
        if (existing) {
            return res.status(409).json({
                success: false,
                message: `Role with slug '${resolvedSlug}' already exists in this tenant`,
            });
        }

        const role = await Role.create({
            name: String(name).trim(),
            slug: resolvedSlug,
            description: description ? String(description).trim() : '',
            permissions: normalizePermissions(permInput),
            isSystem: false,
        });

        return res.status(201).json({
            success: true,
            data: formatRoleResponse(role, 0),
        });
    } catch (error) {
        return next(error);
    }
};

// PATCH /api/roles/:id
export const updateRole = async (req, res, next) => {
    try {
        const { id } = req.params;
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid role ID format',
            });
        }

        const Role = getRoleModel(req.tenantDb);
        const User = getUserModel(req.tenantDb);
        const role = await Role.findById(id);

        if (!role) {
            return res.status(404).json({
                success: false,
                message: 'Role not found in this tenant',
            });
        }

        const { name, slug, description, permissions } = req.body || {};
        const updates = {};
        let slugChanged = false;

        if (name !== undefined) {
            if (!String(name).trim()) {
                return res.status(400).json({
                    success: false,
                    message: 'Role name cannot be empty',
                });
            }
            updates.name = String(name).trim();
        }

        if (description !== undefined) {
            updates.description = String(description).trim();
        }

        if (slug !== undefined) {
            const cleanedSlug = buildSlug(slug);
            if (cleanedSlug !== role.slug) {
                if (role.isSystem) {
                    return res.status(403).json({
                        success: false,
                        message: 'System role slugs cannot be renamed',
                    });
                }
                if (!cleanedSlug || !SLUG_REGEX.test(cleanedSlug)) {
                    return res.status(400).json({
                        success: false,
                        message: 'Role slug must contain only lowercase letters, numbers, and hyphens',
                    });
                }
                if (LEGACY_ROLE_ALIASES[cleanedSlug]) {
                    return res.status(400).json({
                        success: false,
                        message: `Role slug '${cleanedSlug}' is reserved as an alias for '${LEGACY_ROLE_ALIASES[cleanedSlug]}'`,
                    });
                }
                const duplicate = await Role.findOne({ slug: cleanedSlug, _id: { $ne: role._id } });
                if (duplicate) {
                    return res.status(409).json({
                        success: false,
                        message: `Role with slug '${cleanedSlug}' already exists in this tenant`,
                    });
                }
                updates.slug = cleanedSlug;
                slugChanged = true;
            }
        }

        if (permissions !== undefined) {
            if (role.isSystem && role.slug === 'owner') {
                return res.status(403).json({
                    success: false,
                    message: "The system 'owner' role permissions cannot be restricted",
                });
            }
            const check = validatePermissions(permissions);
            if (!check.valid) {
                return res.status(400).json({
                    success: false,
                    message: check.message,
                });
            }
            updates.permissions = normalizePermissions(permissions);
        }

        if (Object.keys(updates).length === 0) {
            return res.status(400).json({
                success: false,
                message: 'Provide at least name, slug, description, or permissions to update',
            });
        }

        const updatedRole = await Role.findByIdAndUpdate(
            id,
            { $set: updates },
            { new: true, runValidators: true }
        );

        if (slugChanged) {
            await User.updateMany({ roleRef: updatedRole._id }, { $set: { role: updates.slug } });
        }

        const assignedUsersCount = await User.countDocuments({
            $or: [{ roleRef: updatedRole._id }, { role: updatedRole.slug }],
        });

        return res.status(200).json({
            success: true,
            data: formatRoleResponse(updatedRole, assignedUsersCount),
        });
    } catch (error) {
        return next(error);
    }
};

// DELETE /api/roles/:id
export const deleteRole = async (req, res, next) => {
    try {
        const { id } = req.params;
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid role ID format',
            });
        }

        const Role = getRoleModel(req.tenantDb);
        const User = getUserModel(req.tenantDb);
        const role = await Role.findById(id);

        if (!role) {
            return res.status(404).json({
                success: false,
                message: 'Role not found in this tenant',
            });
        }

        if (role.isSystem) {
            return res.status(403).json({
                success: false,
                message: `System role '${role.slug}' cannot be deleted`,
            });
        }

        const assignedCount = await User.countDocuments({
            $or: [{ roleRef: role._id }, { role: role.slug }],
        });

        if (assignedCount > 0) {
            return res.status(409).json({
                success: false,
                message: `Cannot delete role '${role.slug}': ${assignedCount} user(s) are currently assigned to it`,
            });
        }

        await Role.findByIdAndDelete(id);

        return res.status(200).json({
            success: true,
            message: `Role '${role.slug}' deleted successfully`,
        });
    } catch (error) {
        return next(error);
    }
};

// PATCH /api/roles/users/:id/flags
export const updateUserFeatureFlags = async (req, res, next) => {
    try {
        const { id } = req.params;
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid user ID format',
            });
        }

        const body = req.body || {};
        const flagPayload =
            body.featureFlags && typeof body.featureFlags === 'object' && !Array.isArray(body.featureFlags)
                ? body.featureFlags
                : body;

        const entries = Object.entries(flagPayload);
        if (entries.length === 0) {
            return res.status(400).json({
                success: false,
                message: `Provide at least one feature flag: ${VALID_FEATURE_FLAGS.join(', ')}`,
            });
        }

        const setUpdates = {};
        for (const [key, value] of entries) {
            if (!VALID_FEATURE_FLAGS.includes(key)) {
                return res.status(400).json({
                    success: false,
                    message: `Unknown feature flag '${key}'. Allowed: ${VALID_FEATURE_FLAGS.join(', ')}`,
                });
            }
            if (typeof value !== 'boolean') {
                return res.status(400).json({
                    success: false,
                    message: `Feature flag '${key}' must be a boolean`,
                });
            }
            setUpdates[`featureFlags.${key}`] = value;
        }

        const User = getUserModel(req.tenantDb);
        const updatedUser = await User.findByIdAndUpdate(
            id,
            { $set: setUpdates },
            { new: true, runValidators: true }
        );

        if (!updatedUser) {
            return res.status(404).json({
                success: false,
                message: 'User not found in this tenant',
            });
        }

        return res.status(200).json({
            success: true,
            data: updatedUser.toSafeObject(),
        });
    } catch (error) {
        return next(error);
    }
};