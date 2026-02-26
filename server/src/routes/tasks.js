import express from 'express';
import {
  getProjectById, getTaskById, getTasks, createTask, updateTask, deleteTask,
  getSubtasksByTaskId, getSubtaskById, createSubtask, updateSubtask, deleteSubtask
} from '../config/database.js';
import { eventProducer } from '../config/events.js';
import { authenticateToken, requireOwnership } from '../middleware/auth.js';
import { validateTask } from '../middleware/validation.js';

const router = express.Router();

// Middleware to restrict non-admin users to only viewing tasks and subtasks
function restrictUserToViewOnly(req, res, next) {
  if (req.user && req.user.role === 'user' && req.method !== 'GET') {
    return res.status(403).json({ error: 'Users can only view tasks and subtasks.' });
  }
  next();
}

// Apply the middleware to all task routes
router.use(restrictUserToViewOnly);

// Get all tasks for a project
router.get('/:projectId/tasks', authenticateToken, async (req, res) => {
  try {
    const project = await getProjectById(req.params.projectId, req.user.tenantId);
    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }
    // Remove project.created_by check for RBAC based on assignee
    const tasks = await getTasks(req.params.projectId, req.user);
    res.json(tasks);
  } catch (error) {
    console.error('Get tasks error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get task by ID
router.get('/:projectId/tasks/:id', authenticateToken, async (req, res) => {
  try {
    const task = await getTaskById(req.params.id, req.user.tenantId);
    if (!task || task.project_id !== req.params.projectId) {
      return res.status(404).json({ error: 'Task not found' });
    }
    const project = await getProjectById(task.project_id, req.user.tenantId);
    if (req.user.role !== 'admin' && project.created_by !== req.user.id) {
      return res.status(403).json({ error: 'Access denied' });
    }
    res.json(task);
  } catch (error) {
    console.error('Get task error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Create task
router.post('/:projectId/tasks', authenticateToken, validateTask, async (req, res) => {
  try {
    const project = await getProjectById(req.params.projectId, req.user.tenantId);
    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }
    if (req.user.role !== 'admin' && project.created_by !== req.user.id) {
      return res.status(403).json({ error: 'Access denied' });
    }
    const taskData = {
      ...req.body,
      projectId: req.params.projectId,
      createdBy: req.user.id,
      tenantId: req.user.tenantId,
      status: req.body.status || 'todo',
      priority: req.body.priority || 'medium'
    };
    const task = await createTask(taskData);
    await eventProducer.publish('task-events', {
      type: 'task.created',
      resource: 'task',
      resourceId: task.id,
      user: req.user.email,
      userId: req.user.id,
      tenantId: req.user.tenantId,
      data: task
    });
    res.status(201).json(task);
  } catch (error) {
    console.error('Create task error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update task
router.put('/:projectId/tasks/:id', authenticateToken, validateTask, async (req, res) => {
  try {
    const task = await getTaskById(req.params.id, req.user.tenantId);
    if (!task || task.project_id !== req.params.projectId) {
      return res.status(404).json({ error: 'Task not found' });
    }
    const project = await getProjectById(task.project_id, req.user.tenantId);
    if (req.user.role !== 'admin' && project.created_by !== req.user.id) {
      return res.status(403).json({ error: 'Access denied' });
    }
    const updateData = {
      title: req.body.title,
      description: req.body.description,
      status: req.body.status,
      priority: req.body.priority,
      due_date: req.body.dueDate // map camelCase to snake_case
    };
    const updatedTask = await updateTask(req.params.id, updateData, req.user.tenantId);
    await eventProducer.publish('task-events', {
      type: 'task.updated',
      resource: 'task',
      resourceId: updatedTask.id,
      user: req.user.email,
      userId: req.user.id,
      tenantId: req.user.tenantId,
      data: updatedTask
    });
    res.json(updatedTask);
  } catch (error) {
    console.error('Update task error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Delete task
router.delete('/:projectId/tasks/:id', authenticateToken, async (req, res) => {
  try {
    const task = await getTaskById(req.params.id, req.user.tenantId);
    if (!task || task.project_id !== req.params.projectId) {
      return res.status(404).json({ error: 'Task not found' });
    }
    const project = await getProjectById(task.project_id, req.user.tenantId);
    if (req.user.role !== 'admin' && project.created_by !== req.user.id) {
      return res.status(403).json({ error: 'Access denied' });
    }
    await deleteTask(req.params.id, req.user.tenantId);
    await eventProducer.publish('task-events', {
      type: 'task.deleted',
      resource: 'task',
      resourceId: task.id,
      user: req.user.email,
      userId: req.user.id,
      tenantId: req.user.tenantId,
      data: task
    });
    res.json({ message: 'Task deleted successfully' });
  } catch (error) {
    console.error('Delete task error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get subtasks for a task
router.get('/:projectId/tasks/:taskId/subtasks', authenticateToken, async (req, res) => {
  try {
    const project = await getProjectById(req.params.projectId, req.user.tenantId);
    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }
    // Remove project.created_by check for RBAC based on assignee
    const subtasks = await getSubtasksByTaskId(req.params.taskId, req.user);
    res.json(subtasks);
  } catch (error) {
    console.error('Get subtasks error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Create subtask
router.post('/:projectId/tasks/:taskId/subtasks', authenticateToken, validateTask, async (req, res) => {
  try {
    const project = await getProjectById(req.params.projectId, req.user.tenantId);
    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }
    if (req.user.role !== 'admin' && project.created_by !== req.user.id) {
      return res.status(403).json({ error: 'Access denied' });
    }
    const parentTask = await getTaskById(req.params.taskId, req.user.tenantId);
    if (!parentTask || parentTask.project_id !== req.params.projectId) {
      return res.status(404).json({ error: 'Parent task not found' });
    }
    const subtaskData = {
      taskId: req.params.taskId,
      title: req.body.title,
      description: req.body.description,
      status: req.body.status || 'todo',
      assignee: req.body.assignee,
      due_date: req.body.dueDate // map camelCase to snake_case
    };
    const subtask = await createSubtask(subtaskData);
    await eventProducer.publish('task-events', {
      type: 'subtask.created',
      resource: 'subtask',
      resourceId: subtask.id,
      parentResourceId: req.params.taskId,
      user: req.user.email,
      userId: req.user.id,
      tenantId: req.user.tenantId,
      data: subtask
    });
    res.status(201).json(subtask);
  } catch (error) {
    console.error('Create subtask error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update subtask
router.put('/:projectId/tasks/:taskId/subtasks/:subtaskId', authenticateToken, validateTask, async (req, res) => {
  try {
    // Check if user has access to the project
    const project = await getProjectById(req.params.projectId, req.user.tenantId);
    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }
    if (req.user.role !== 'admin' && project.created_by !== req.user.id) {
      return res.status(403).json({ error: 'Access denied' });
    }
    // Check if parent task exists
    const parentTask = await getTaskById(req.params.taskId, req.user.tenantId);
    if (!parentTask || parentTask.project_id !== req.params.projectId) {
      return res.status(404).json({ error: 'Parent task not found' });
    }
    // Check if subtask exists
    const subtask = await getSubtaskById(req.params.subtaskId, req.user.tenantId);
    if (!subtask || subtask.task_id !== req.params.taskId) {
      return res.status(404).json({ error: 'Subtask not found' });
    }
    const updateData = {
      title: req.body.title,
      description: req.body.description,
      status: req.body.status,
      assignee: req.body.assignee,
      due_date: req.body.dueDate
    };
    const updatedSubtask = await updateSubtask(req.params.subtaskId, updateData, req.user.tenantId);
    // Publish event
    await eventProducer.publish('task-events', {
      type: 'subtask.updated',
      resource: 'subtask',
      resourceId: updatedSubtask.id,
      parentResourceId: req.params.taskId,
      user: req.user.email,
      userId: req.user.id,
      tenantId: req.user.tenantId,
      data: updatedSubtask
    });
    res.json(updatedSubtask);
  } catch (error) {
    console.error('Update subtask error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Delete subtask
router.delete('/:projectId/tasks/:taskId/subtasks/:subtaskId', authenticateToken, async (req, res) => {
  try {
    // Check if user has access to the project
    const project = await getProjectById(req.params.projectId, req.user.tenantId);
    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }
    if (req.user.role !== 'admin' && project.created_by !== req.user.id) {
      return res.status(403).json({ error: 'Access denied' });
    }
    // Check if parent task exists
    const parentTask = await getTaskById(req.params.taskId, req.user.tenantId);
    if (!parentTask || parentTask.project_id !== req.params.projectId) {
      return res.status(404).json({ error: 'Parent task not found' });
    }
    // Check if subtask exists
    const subtask = await getSubtaskById(req.params.subtaskId, req.user.tenantId);
    if (!subtask || subtask.task_id !== req.params.taskId) {
      return res.status(404).json({ error: 'Subtask not found' });
    }
    await deleteSubtask(req.params.subtaskId, req.user.tenantId);
    // Publish event
    await eventProducer.publish('task-events', {
      type: 'subtask.deleted',
      resource: 'subtask',
      resourceId: subtask.id,
      parentResourceId: req.params.taskId,
      user: req.user.email,
      userId: req.user.id,
      tenantId: req.user.tenantId,
      data: subtask
    });
    res.json({ message: 'Subtask deleted successfully' });
  } catch (error) {
    console.error('Delete subtask error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;