import { Router } from 'express';
import {
  listProjects,
  getProjectById,
  createProject,
  updateProject,
  deleteProject,
} from '../controllers/project.controller.js';

export const buildProjectRoutes = ({ tenantResolver, requireAuth }) => {
  const router = Router();

  // Every project route requires both a resolved tenant DB and an authenticated user
  if (tenantResolver) router.use(tenantResolver);
  if (requireAuth) router.use(requireAuth);

  router.get('/', listProjects);
  router.get('/:id', getProjectById);
  router.post('/', createProject);
  router.patch('/:id', updateProject);
  router.delete('/:id', deleteProject);

  return router;
};