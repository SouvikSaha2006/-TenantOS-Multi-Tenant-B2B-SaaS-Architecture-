import { Router } from 'express';
import { tenantResolver } from '../middleware/tenantResolver.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { authorizePermission } from '../middleware/rbac.middleware.js';
import {
    createCheckout,
    getBillingUsage,
    triggerUsageSync,
} from '../controllers/billing.controller.js';

const router = Router();

// Every tenant billing endpoint requires tenant resolution + valid tenant-scoped JWT
router.use(tenantResolver, authenticate);

router.get('/usage', authorizePermission('read', 'billing'), getBillingUsage);
router.post('/sync', authorizePermission('edit', 'billing'), triggerUsageSync);
router.post('/checkout', authorizePermission('edit', 'billing'), createCheckout);

export default router;