import { Router } from 'express';
import {
  getTenantConfig,
  createOnboardTenantHandler,
  createSetTenantStatusHandler,
} from '../controllers/tenant.controller.js';

export const buildTenantRoutes = ({ TenantModel, tenantResolver } = {}) => {
  const router = Router();

  router.post('/onboard', createOnboardTenantHandler(TenantModel));

  const tenantGuards = tenantResolver ? [tenantResolver] : [];

  router.get('/config', ...tenantGuards, getTenantConfig);
  router.patch('/status', ...tenantGuards, createSetTenantStatusHandler(TenantModel));

  return router;
};