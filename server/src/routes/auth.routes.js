import { Router } from 'express';
import {
  registerUser,
  loginUser,
  getCurrentUser,
  activateInvite,
} from '../controllers/auth.controller.js';

export const buildAuthRoutes = ({ tenantResolver, requireAuth } = {}) => {
  const router = Router();

  const tenantGuards = tenantResolver ? [tenantResolver] : [];

  // All auth routes are strictly scoped to the resolved tenant DB
  router.post('/register', ...tenantGuards, registerUser);
  router.post('/login', ...tenantGuards, loginUser);
  router.post('/activate', ...tenantGuards, activateInvite);

  if (requireAuth) {
    router.get('/me', ...tenantGuards, requireAuth, getCurrentUser);
  }

  return router;
};