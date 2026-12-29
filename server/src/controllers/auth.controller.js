import bcrypt from 'bcryptjs';
import { getUserModel } from '../models/tenant/User.model.js';
import { getRoleModel } from '../models/tenant/Role.model.js';
import { SYSTEM_ROLE_TEMPLATES, normalizeRoleSlug } from '../config/permissions.js';
import { resolveUserAccess } from '../middleware/rbac.middleware.js';
import { signTenantToken } from '../utils/jwt.js';

export const register = async (req, res, next) => {
    try {
        const { name, email, password, role } = req.body;

        if (!name || !email || !password) {
            return res.status(400).json({
                success: false,
                message: 'name, email, and password are required',
            });
        }

        if (password.length < 6) {
            return res.status(400).json({
                success: false,
                message: 'Password must be at least 6 characters long',
            });
        }

        const User = getUserModel(req.tenantDb);
        const Role = getRoleModel(req.tenantDb);
        const normalizedEmail = email.trim().toLowerCase();

        const existing = await User.findOne({ email: normalizedEmail });
        if (existing) {
            return res.status(409).json({
                success: false,
                message: 'A user with this email already exists in this tenant',
            });
        }

        const roleSlug = role ? normalizeRoleSlug(role) : 'manager';
        const roleDoc = await Role.findOne({ slug: roleSlug }).lean();

        if (!roleDoc && !SYSTEM_ROLE_TEMPLATES[roleSlug]) {
            return res.status(400).json({
                success: false,
                message: `Invalid role '${role}'. No matching system or custom role exists in this tenant.`,
            });
        }

        const passwordHash = await bcrypt.hash(password, 10);

        const user = await User.create({
            name: name.trim(),
            email: normalizedEmail,
            passwordHash,
            role: roleSlug,
            roleRef: roleDoc ? roleDoc._id : null,
        });

        const access = await resolveUserAccess(req.tenantDb, user);

        const token = signTenantToken({
            userId: user._id,
            tenantId: req.tenant.id,
            subdomain: req.tenant.subdomain,
            role: user.role,
        });

        return res.status(201).json({
            success: true,
            data: {
                token,
                user: {
                    ...user.toSafeObject(),
                    roleSlug: access.roleSlug,
                    roleName: access.roleName,
                    permissionMatrix: access.permissionMatrix,
                    permissions: access.permissions,
                },
                tenant: {
                    id: req.tenant.id,
                    subdomain: req.tenant.subdomain,
                    name: req.tenant.name,
                },
            },
        });
    } catch (error) {
        return next(error);
    }
};

export const login = async (req, res, next) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                success: false,
                message: 'email and password are required',
            });
        }

        const User = getUserModel(req.tenantDb);
        const normalizedEmail = email.trim().toLowerCase();

        const user = await User.findOne({ email: normalizedEmail }).select('+passwordHash');
        if (!user) {
            return res.status(401).json({
                success: false,
                message: 'Invalid email or password',
            });
        }

        if (user.status !== 'active') {
            return res.status(403).json({
                success: false,
                message: `User account is ${user.status}`,
            });
        }

        const isMatch = await bcrypt.compare(password, user.passwordHash);
        if (!isMatch) {
            return res.status(401).json({
                success: false,
                message: 'Invalid email or password',
            });
        }

        const access = await resolveUserAccess(req.tenantDb, user);

        const token = signTenantToken({
            userId: user._id,
            tenantId: req.tenant.id,
            subdomain: req.tenant.subdomain,
            role: user.role,
        });

        return res.status(200).json({
            success: true,
            data: {
                token,
                user: {
                    ...user.toSafeObject(),
                    roleSlug: access.roleSlug,
                    roleName: access.roleName,
                    permissionMatrix: access.permissionMatrix,
                    permissions: access.permissions,
                },
                tenant: {
                    id: req.tenant.id,
                    subdomain: req.tenant.subdomain,
                    name: req.tenant.name,
                },
            },
        });
    } catch (error) {
        return next(error);
    }
};

export const getMe = async (req, res) => {
    return res.status(200).json({
        success: true,
        data: {
            user: req.user,
            tenant: req.tenant,
        },
    });
};