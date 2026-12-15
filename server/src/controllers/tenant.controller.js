// GET /api/tenant/config
// Reads req.tenant attached by the lead's tenantResolver middleware
export const getTenantConfig = async (req, res, next) => {
  try {
    const tenant = req.tenant;

    if (!tenant) {
      return res.status(404).json({
        success: false,
        message: 'Tenant not found for this subdomain',
      });
    }

    return res.status(200).json({
      success: true,
      data: {
        id: tenant._id || tenant.id,
        name: tenant.name,
        subdomain: tenant.subdomain,
        status: tenant.status || 'active',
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
// Registers a new tenant in the Master DB
export const createOnboardTenantHandler = (TenantModel) => async (req, res, next) => {
  try {
    const { name, subdomain, dbUri, branding } = req.body;

    if (!name || !subdomain || !dbUri) {
      return res.status(400).json({
        success: false,
        message: 'name, subdomain, and dbUri are required',
      });
    }

    const cleanSubdomain = subdomain.trim().toLowerCase();
    const existing = await TenantModel.findOne({ subdomain: cleanSubdomain });

    if (existing) {
      return res.status(409).json({
        success: false,
        message: `Subdomain "${cleanSubdomain}" is already registered`,
      });
    }

    const tenant = await TenantModel.create({
      name: name.trim(),
      subdomain: cleanSubdomain,
      dbUri: dbUri.trim(),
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
        status: tenant.status || 'active',
        branding: tenant.branding,
      },
    });
  } catch (error) {
    next(error);
  }
};