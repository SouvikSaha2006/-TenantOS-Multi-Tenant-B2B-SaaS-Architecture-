import { Router } from 'express';
import { tenantResolver } from '../middleware/tenantResolver.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { authorizeRoles } from '../middleware/rbac.middleware.js';
import {
    createProject,
    getProjects,
    getProjectById,
    updateProject,
    deleteProject,
} from '../controllers/project.controller.js';

const router = Router();

// Every project route requires tenant resolution + valid tenant-scoped JWT
router.use(tenantResolver, authenticate);

router.get('/', authorizeRoles('owner', 'admin', 'member', 'viewer'), getProjects);
router.get('/:id', authorizeRoles('owner', 'admin', 'member', 'viewer'), getProjectById);
router.post('/', authorizeRoles('owner', 'admin', 'member'), createProject);
router.patch('/:id', authorizeRoles('owner', 'admin', 'member'), updateProject);
router.delete('/:id', authorizeRoles('owner', 'admin'), deleteProject);

export default router;