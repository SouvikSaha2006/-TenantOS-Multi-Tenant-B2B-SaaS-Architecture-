import { verifyTenantToken } from '../utils/jwt.js';
import { getUserModel } from '../models/tenant/User.model.js';
import { resolveUserAccess } from './rbac.middleware.js';

export const authenticate = async (req, res, next) => {
    try {
        const authHeader = req.headers.authorization || '';
        if (!authHeader.startsWith('Bearer ')) {
            return res.status(401).json({
                success: false,
                message: 'Authorization token is missing or malformed',
            });
        }

        const token = authHeader.slice(7).trim();
        let decoded;

        try {
            decoded = verifyTenantToken(token);
        } catch (err) {
            return res.status(401).json({
                success: false,
                message: 'Invalid or expired token',
            });
        }

        // Cross-Tenant Replay Guard
        if (
            !req.tenant ||
            decoded.subdomain !== req.tenant.subdomain ||
            String(decoded.tenantId) !== String(req.tenant.id)
        ) {
            return res.status(403).json({
                success: false,
                message: 'Cross-tenant access denied: token does not belong to this tenant',
            });
        }

        const User = getUserModel(req.tenantDb);
        const user = await User.findById(decoded.sub);

        if (!user) {
            return res.status(401).json({
                success: false,
                message: 'User no longer exists in this tenant',
            });
        }

        if (user.status !== 'active') {
            return res.status(403).json({
                success: false,
                message: `User account is ${user.status}`,
            });
        }

        const access = await resolveUserAccess(req.tenantDb, user);

        req.user = {
            ...user.toSafeObject(),
            roleSlug: access.roleSlug,
            roleName: access.roleName,
            permissionMatrix: access.permissionMatrix,
            permissions: access.permissions,
        };

        return next();
    } catch (error) {
        return next(error);
    }
};

export default authenticate;