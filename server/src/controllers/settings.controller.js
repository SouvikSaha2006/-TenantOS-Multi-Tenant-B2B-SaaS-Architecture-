import { getAuditLogModel, recordAuditLog } from '../models/tenant/AuditLog.model.js';

// PATCH /api/settings/branding
// Updates tenant branding in Master DB and records an audit log in req.tenantDb
export const createUpdateBrandingHandler = (TenantModel) => async (req, res, next) => {
  try {
    const tenant = req.tenant;
    const tenantDb = req.tenantDb;
    const actorId = req.user?.userId || req.user?._id || req.user?.id;

    if (!tenant || !tenantDb) {
      return res.status(400).json({
        success: false,
        message: 'Tenant context (req.tenant, req.tenantDb) is missing',
      });
    }

    const { name, primaryColor, logoUrl } = req.body;
    const updates = {};

    if (name !== undefined && name.trim()) updates.name = name.trim();
    if (primaryColor !== undefined) updates['branding.primaryColor'] = primaryColor.trim();
    if (logoUrl !== undefined) updates['branding.logoUrl'] = logoUrl.trim();

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Provide at least name, primaryColor, or logoUrl to update',
      });
    }

    const updatedTenant = await TenantModel.findByIdAndUpdate(
      tenant._id || tenant.id,
      { $set: updates },
      { new: true, runValidators: true }
    );

    if (!updatedTenant) {
      return res.status(404).json({
        success: false,
        message: 'Tenant not found in Master DB',
      });
    }

    await recordAuditLog(tenantDb, {
      actorId,
      action: 'TENANT_BRANDING_UPDATED',
      resource: 'tenant_settings',
      metadata: updates,
    });

    return res.status(200).json({
      success: true,
      data: {
        id: updatedTenant._id,
        name: updatedTenant.name,
        subdomain: updatedTenant.subdomain,
        branding: updatedTenant.branding,
      },
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/settings/audit-logs
// Returns recent tenant-isolated audit logs (optional ?limit=50)
export const listAuditLogs = async (req, res, next) => {
  try {
    if (!req.tenantDb) {
      return res.status(400).json({
        success: false,
        message: 'Tenant database connection (req.tenantDb) is missing',
      });
    }

    const AuditLog = getAuditLogModel(req.tenantDb);
    const limit = Math.min(parseInt(req.query.limit, 10) || 50, 100);

    const logs = await AuditLog.find()
      .sort({ createdAt: -1 })
      .limit(limit)
      .populate('actorId', 'name email role');

    return res.status(200).json({
      success: true,
      count: logs.length,
      data: logs,
    });
  } catch (error) {
    next(error);
  }
};