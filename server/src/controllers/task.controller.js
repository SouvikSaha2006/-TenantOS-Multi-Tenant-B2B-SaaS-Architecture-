import mongoose from 'mongoose';
import { getTaskModel } from '../models/tenant/Task.model.js';
import { getProjectModel } from '../models/tenant/Project.model.js';
import { recordAuditLog } from '../models/tenant/AuditLog.model.js';

const ALLOWED_PRIORITIES = ['low', 'medium', 'high'];
const ALLOWED_STATUSES = ['todo', 'in_progress', 'done'];

const ensureTaskModel = (req, res) => {
  if (!req.tenantDb) {
    res.status(400).json({
      success: false,
      message: 'Tenant database connection (req.tenantDb) is missing',
    });
    return null;
  }
  return getTaskModel(req.tenantDb);
};

// GET /api/tasks?projectId=&status=&priority=
export const listTasks = async (req, res, next) => {
  try {
    const Task = ensureTaskModel(req, res);
    if (!Task) return;

    const filter = {};
    if (req.query.projectId) {
      if (!mongoose.Types.ObjectId.isValid(req.query.projectId)) {
        return res.status(400).json({ success: false, message: 'Invalid projectId format' });
      }
      filter.projectId = req.query.projectId;
    }
    if (req.query.status) filter.status = req.query.status;
    if (req.query.priority) filter.priority = req.query.priority;

    const tasks = await Task.find(filter)
      .sort({ createdAt: -1 })
      .populate('assigneeId', 'name email role')
      .populate('createdBy', 'name email role');

    return res.status(200).json({
      success: true,
      count: tasks.length,
      data: tasks,
    });
  } catch (error) {
    next(error);
  }
};

// POST /api/tasks
export const createTask = async (req, res, next) => {
  try {
    const Task = ensureTaskModel(req, res);
    if (!Task) return;

    const { projectId, title, description, assigneeId, priority, status, dueDate } = req.body;
    const actorId = req.user?.userId || req.user?._id || req.user?.id;

    if (!actorId) {
      return res.status(401).json({ success: false, message: 'Authenticated user context is required' });
    }
    if (!projectId || !mongoose.Types.ObjectId.isValid(projectId)) {
      return res.status(400).json({ success: false, message: 'Valid projectId is required' });
    }
    if (!title || !title.trim()) {
      return res.status(400).json({ success: false, message: 'Task title is required' });
    }
    if (priority !== undefined && !ALLOWED_PRIORITIES.includes(priority)) {
      return res.status(400).json({ success: false, message: `Invalid priority. Use: ${ALLOWED_PRIORITIES.join(', ')}` });
    }
    if (status !== undefined && !ALLOWED_STATUSES.includes(status)) {
      return res.status(400).json({ success: false, message: `Invalid status. Use: ${ALLOWED_STATUSES.join(', ')}` });
    }

    // Confirm project exists inside THIS tenant's DB before creating the task
    const Project = getProjectModel(req.tenantDb);
    const project = await Project.findById(projectId);
    if (!project) {
      return res.status(404).json({ success: false, message: 'Project not found in this tenant workspace' });
    }

    const task = await Task.create({
      projectId,
      title: title.trim(),
      description: description ? description.trim() : '',
      assigneeId: assigneeId || null,
      priority: priority || 'medium',
      status: status || 'todo',
      dueDate: dueDate || null,
      createdBy: actorId,
    });

    await recordAuditLog(req.tenantDb, {
      actorId,
      action: 'TASK_CREATED',
      resource: 'task',
      metadata: { taskId: task._id, projectId: task.projectId, title: task.title },
    });

    return res.status(201).json({ success: true, data: task });
  } catch (error) {
    next(error);
  }
};

// PATCH /api/tasks/:id
export const updateTask = async (req, res, next) => {
  try {
    const Task = ensureTaskModel(req, res);
    if (!Task) return;

    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid task ID format' });
    }

    const updates = {};
    if (req.body.title !== undefined) updates.title = req.body.title.trim();
    if (req.body.description !== undefined) updates.description = req.body.description.trim();
    if (req.body.assigneeId !== undefined) updates.assigneeId = req.body.assigneeId || null;
    if (req.body.dueDate !== undefined) updates.dueDate = req.body.dueDate || null;

    if (req.body.priority !== undefined) {
      if (!ALLOWED_PRIORITIES.includes(req.body.priority)) {
        return res.status(400).json({ success: false, message: `Invalid priority. Use: ${ALLOWED_PRIORITIES.join(', ')}` });
      }
      updates.priority = req.body.priority;
    }

    if (req.body.status !== undefined) {
      if (!ALLOWED_STATUSES.includes(req.body.status)) {
        return res.status(400).json({ success: false, message: `Invalid status. Use: ${ALLOWED_STATUSES.join(', ')}` });
      }
      updates.status = req.body.status;
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({ success: false, message: 'No valid fields provided to update' });
    }

    const task = await Task.findByIdAndUpdate(
      id,
      { $set: updates },
      { new: true, runValidators: true }
    );

    if (!task) {
      return res.status(404).json({ success: false, message: 'Task not found in this tenant workspace' });
    }

    await recordAuditLog(req.tenantDb, {
      actorId: req.user?.userId || req.user?._id || req.user?.id,
      action: 'TASK_UPDATED',
      resource: 'task',
      metadata: { taskId: task._id, updates },
    });

    return res.status(200).json({ success: true, data: task });
  } catch (error) {
    next(error);
  }
};

// DELETE /api/tasks/:id
export const deleteTask = async (req, res, next) => {
  try {
    const Task = ensureTaskModel(req, res);
    if (!Task) return;

    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid task ID format' });
    }

    const task = await Task.findByIdAndDelete(id);
    if (!task) {
      return res.status(404).json({ success: false, message: 'Task not found in this tenant workspace' });
    }

    await recordAuditLog(req.tenantDb, {
      actorId: req.user?.userId || req.user?._id || req.user?.id,
      action: 'TASK_DELETED',
      resource: 'task',
      metadata: { taskId: task._id, projectId: task.projectId },
    });

    return res.status(200).json({ success: true, message: 'Task deleted successfully' });
  } catch (error) {
    next(error);
  }
};