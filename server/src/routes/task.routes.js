import { Router } from 'express';
import {
  listTasks,
  createTask,
  updateTask,
  deleteTask,
} from '../controllers/task.controller.js';

export const buildTaskRoutes = ({ tenantResolver, requireAuth } = {}) => {
  const router = Router();

  if (tenantResolver) router.use(tenantResolver);
  if (requireAuth) router.use(requireAuth);

  router.get('/', listTasks);
  router.post('/', createTask);
  router.patch('/:id', updateTask);
  router.delete('/:id', deleteTask);

  return router;
};