import { Router } from 'express';
import { tenantResolver } from '../middleware/tenantResolver.js';

const router = Router();

// GET /api/tenant/context
// Resolves the current tenant from the wildcard subdomain and returns public config
router.get('/context', tenantResolver, (req, res) => {
    res.status(200).json({
        success: true,
        data: req.tenant,
    });
});

export default router;