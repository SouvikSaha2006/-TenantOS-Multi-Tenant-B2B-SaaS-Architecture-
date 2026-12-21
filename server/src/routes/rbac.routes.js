import { Router } from 'express';
import {
  requireRole,
  listTenantUsers,
  inviteUser,
  updateUserRole,
} from '../controllers/rbac.controller.js';

export const buildRbacRoutes = ({ tenantResolver, requireAuth }) => {
  const router = Router();

  if (tenantResolver) router.use(tenantResolver);
  if (requireAuth) router.use(requireAuth);

  // Only owners and admins can manage tenant users and roles
  router.use(requireRole('owner', 'admin'));

  router.get('/users', listTenantUsers);
  router.post('/invite', inviteUser);
  router.patch('/users/:id/role', updateUserRole);

  return router;
};