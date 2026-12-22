import { Router } from 'express';
import { requireRole } from '../controllers/rbac.controller.js';
import {
  createUpdateBrandingHandler,
  listAuditLogs,
} from '../controllers/settings.controller.js';

export const buildSettingsRoutes = ({ TenantModel, tenantResolver, requireAuth }) => {
  const router = Router();

  if (tenantResolver) router.use(tenantResolver);
  if (requireAuth) router.use(requireAuth);

  // Restrict branding updates and audit log access to owners and admins
  router.use(requireRole('owner', 'admin'));

  router.patch('/branding', createUpdateBrandingHandler(TenantModel));
  router.get('/audit-logs', listAuditLogs);

  return router;
};