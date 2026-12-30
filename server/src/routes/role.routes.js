import { Router } from 'express';
import { tenantResolver } from '../middleware/tenantResolver.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { authorizePermission } from '../middleware/rbac.middleware.js';
import {
    createRole,
    deleteRole,
    getPermissionCatalog,
    listRoles,
    updateRole,
    updateUserFeatureFlags,
} from '../controllers/role.controller.js';

const router = Router();

// All role & feature-flag routes are strictly tenant-scoped and JWT-protected
router.use(tenantResolver, authenticate);

router.get('/permissions', authorizePermission('read', 'roles'), getPermissionCatalog);
router.get('/', authorizePermission('read', 'roles'), listRoles);
router.post('/', authorizePermission('manage', 'roles'), createRole);
router.patch('/users/:id/flags', authorizePermission('toggle', 'features'), updateUserFeatureFlags);
router.patch('/:id', authorizePermission('manage', 'roles'), updateRole);
router.delete('/:id', authorizePermission('manage', 'roles'), deleteRole);

export default router;