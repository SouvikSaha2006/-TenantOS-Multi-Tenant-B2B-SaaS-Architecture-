import { Router } from 'express';
import { tenantResolver } from '../middleware/tenantResolver.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { authorizePermission } from '../middleware/rbac.middleware.js';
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

router.get('/', authorizePermission('read', 'projects'), getProjects);
router.get('/:id', authorizePermission('read', 'projects'), getProjectById);
router.post('/', authorizePermission('create', 'projects'), createProject);
router.patch('/:id', authorizePermission('update', 'projects'), updateProject);
router.delete('/:id', authorizePermission('delete', 'projects'), deleteProject);

export default router;