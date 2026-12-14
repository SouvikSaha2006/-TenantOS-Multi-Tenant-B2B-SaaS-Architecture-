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