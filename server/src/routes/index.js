import { Router } from 'express';
import { buildTenantRoutes } from './tenant.routes.js';
import { buildAuthRoutes } from './auth.routes.js';
import { buildProjectRoutes } from './project.routes.js';
import { buildRbacRoutes } from './rbac.routes.js';
import { buildSettingsRoutes } from './settings.routes.js';

export const createApiRouter = ({ TenantModel, tenantResolver, requireAuth }) => {
  const api = Router();

  // Lightweight readiness/health probe for deployment & review checks
  api.get('/health', (req, res) => {
    res.status(200).json({
      success: true,
      service: 'tenantos-api',
      branch: 'backend-feature',
      timestamp: new Date().toISOString(),
    });
  });

  api.use('/tenant', buildTenantRoutes({ TenantModel, tenantResolver }));
  api.use('/auth', buildAuthRoutes({ tenantResolver }));
  api.use('/projects', buildProjectRoutes({ tenantResolver, requireAuth }));
  api.use('/rbac', buildRbacRoutes({ tenantResolver, requireAuth }));
  api.use('/settings', buildSettingsRoutes({ TenantModel, tenantResolver, requireAuth }));

  return api;
};