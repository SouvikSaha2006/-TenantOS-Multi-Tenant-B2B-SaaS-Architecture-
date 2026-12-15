import { Router } from 'express';
import {
  getTenantConfig,
  createOnboardTenantHandler,
} from '../controllers/tenant.controller.js';

export const buildTenantRoutes = ({ TenantModel, tenantResolver }) => {
  const router = Router();

  // Public tenant onboarding endpoint
  router.post('/onboard', createOnboardTenantHandler(TenantModel));

  // Subdomain-scoped white-label config endpoint
  router.get('/config', tenantResolver, getTenantConfig);

  return router;
};