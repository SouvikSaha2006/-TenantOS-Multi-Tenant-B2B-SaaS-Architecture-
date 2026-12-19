import { Router } from 'express';
import { registerUser, loginUser } from '../controllers/auth.controller.js';

export const buildAuthRoutes = ({ tenantResolver }) => {
  const router = Router();

  // All auth routes are strictly scoped to the resolved tenant DB
  router.post('/register', tenantResolver, registerUser);
  router.post('/login', tenantResolver, loginUser);

  return router;
};