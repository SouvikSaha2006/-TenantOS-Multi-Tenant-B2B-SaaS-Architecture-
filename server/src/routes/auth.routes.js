import { Router } from 'express';
import { tenantResolver } from '../middleware/tenantResolver.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { register, login, getMe } from '../controllers/auth.controller.js';

const router = Router();

// All auth routes are strictly tenant-scoped
router.use(tenantResolver);

router.post('/register', register);
router.post('/login', login);
router.get('/me', authenticate, getMe);

export default router;