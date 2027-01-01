const ALLOWED_TENANT_STATUSES = ['active', 'suspended'];

// GET /api/tenant/config
export const getTenantConfig = async (req, res, next) => {
  try {
    const tenant = req.tenant;

    if (!tenant) {
      return res.status(404).json({
        success: false,
        message: 'Tenant workspace not found',
      });
    }

    if (tenant.status === 'suspended') {
      return res.status(403).json({
        success: false,
        message: 'Tenant workspace is suspended',
      });
    }

    return res.status(200).json({
      success: true,
      data: {
        id: tenant._id,
        name: tenant.name,
        subdomain: tenant.subdomain,
        status: tenant.status,
        branding: {
          primaryColor: tenant.branding?.primaryColor || '#2563EB',
          logoUrl: tenant.branding?.logoUrl || '',
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

// POST /api/tenant/onboard
export const createOnboardTenantHandler = (TenantModel) => async (req, res, next) => {
  try {
    const { name, subdomain, dbUri, branding } = req.body;

    if (!name || !subdomain || !dbUri) {
      return res.status(400).json({
        success: false,
        message: 'name, subdomain, and dbUri are required',
      });
    }

    const normalizedSubdomain = subdomain.trim().toLowerCase();
    const existing = await TenantModel.findOne({ subdomain: normalizedSubdomain });

    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'A tenant with this subdomain already exists',
      });
    }

    const tenant = await TenantModel.create({
      name: name.trim(),
      subdomain: normalizedSubdomain,
      dbUri: dbUri.trim(),
      status: 'active',
      branding: {
        primaryColor: branding?.primaryColor || '#2563EB',
        logoUrl: branding?.logoUrl || '',
      },
    });

    return res.status(201).json({
      success: true,
      data: {
        id: tenant._id,
        name: tenant.name,
        subdomain: tenant.subdomain,
        status: tenant.status,
        branding: tenant.branding,
      },
    });
  } catch (error) {
    next(error);
  }
};

// PATCH /api/tenant/status
// Updates tenant lifecycle status ('active' | 'suspended') in Master DB
export const createSetTenantStatusHandler = (TenantModel) => async (req, res, next) => {
  try {
    const tenant = req.tenant;
    const { status } = req.body;

    if (!tenant) {
      return res.status(404).json({
        success: false,
        message: 'Tenant workspace not found',
      });
    }

    if (!status || !ALLOWED_TENANT_STATUSES.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Invalid status. Must be one of: ${ALLOWED_TENANT_STATUSES.join(', ')}`,
      });
    }

    const updatedTenant = await TenantModel.findByIdAndUpdate(
      tenant._id || tenant.id,
      { $set: { status } },
      { new: true, runValidators: true }
    );

    if (!updatedTenant) {
      return res.status(404).json({
        success: false,
        message: 'Tenant not found in Master DB',
      });
    }

    return res.status(200).json({
      success: true,
      data: {
        id: updatedTenant._id,
        subdomain: updatedTenant.subdomain,
        status: updatedTenant.status,
      },
    });
  } catch (error) {
    next(error);
  }
};