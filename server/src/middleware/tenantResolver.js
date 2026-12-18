import { resolveSubdomainFromRequest } from '../utils/subdomain.js';
import { getTenantModel } from '../models/master/Tenant.model.js';
import { getTenantConnection } from '../config/tenantDbManager.js';

export const tenantResolver = async (req, res, next) => {
    try {
        const subdomain = resolveSubdomainFromRequest(req);

        if (!subdomain) {
            return res.status(400).json({
                success: false,
                message: 'Tenant subdomain is missing or invalid',
            });
        }

        const Tenant = getTenantModel();
        const tenant = await Tenant.findOne({ subdomain }).select('+dbUri');

        if (!tenant) {
            return res.status(404).json({
                success: false,
                message: `Tenant '${subdomain}' not found`,
            });
        }

        if (tenant.status !== 'active') {
            return res.status(403).json({
                success: false,
                message: `Tenant '${subdomain}' is currently ${tenant.status}`,
            });
        }

        req.tenant = tenant.toPublicConfig();
        req.tenantDbUri = tenant.dbUri;
        req.tenantDb = await getTenantConnection(tenant.subdomain, tenant.dbUri);

        return next();
    } catch (error) {
        return next(error);
    }
};

export default tenantResolver;