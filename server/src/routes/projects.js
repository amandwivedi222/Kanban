import express from 'express';
import { getProjects, getProjectById, createProject, updateProject, deleteProject } from '../config/database.js';
import { cache } from '../config/cache.js';
import { eventProducer } from '../config/events.js';
import { authenticateToken, requireRole, requireOwnership } from '../middleware/auth.js';
import { validateProject } from '../middleware/validation.js';

const router = express.Router();

// Middleware to restrict non-admin users to only viewing projects
function restrictUserToViewOnly(req, res, next) {
  if (req.user && req.user.role === 'user' && req.method !== 'GET') {
    return res.status(403).json({ error: 'Users can only view projects.' });
  }
  next();
}

// Apply the middleware to all project routes
router.use(restrictUserToViewOnly);

// Get all projects (with caching)
router.get('/', authenticateToken, async (req, res) => {
  try {
    const cacheKey = `projects:${req.user.id}:${req.user.role}`;
    let projects = await cache.get(cacheKey);
    if (!projects) {
      projects = await getProjects(req.user.id, req.user.role, req.user.username, req.user.email);
      await cache.set(cacheKey, projects, 60);
    }
    res.json(projects);
  } catch (error) {
    console.error('Get projects error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get project by ID
router.get('/:id', authenticateToken, async (req, res) => {
  try {
    const project = await getProjectById(req.params.id);
    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }
    if (req.user.role !== 'admin' && project.created_by !== req.user.id) {
      return res.status(403).json({ error: 'Access denied' });
    }
    res.json(project);
  } catch (error) {
    console.error('Get project error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Create project
router.post('/', authenticateToken, validateProject, async (req, res) => {
  try {
    const projectData = {
      ...req.body,
      createdBy: req.user.id,
      status: req.body.status || 'active'
    };
    const project = await createProject(projectData);
    await cache.del(`projects:${req.user.id}:${req.user.role}`);
    await eventProducer.publish('project-events', {
      type: 'project.created',
      resource: 'project',
      resourceId: project.id,
      user: req.user.email,
      userId: req.user.id,
      data: project
    });
    res.status(201).json(project);
  } catch (error) {
    console.error('Create project error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update project
router.put('/:id', authenticateToken, requireOwnership, validateProject, async (req, res) => {
  try {
    const updateData = {
      name: req.body.name,
      description: req.body.description,
      status: req.body.status
    };
    const project = await updateProject(req.params.id, updateData);
    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }
    await cache.del(`projects:${req.user.id}:${req.user.role}`);
    await eventProducer.publish('project-events', {
      type: 'project.updated',
      resource: 'project',
      resourceId: project.id,
      user: req.user.email,
      userId: req.user.id,
      data: project
    });
    res.json(project);
  } catch (error) {
    console.error('Update project error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Delete project
router.delete('/:id', authenticateToken, requireOwnership, async (req, res) => {
  try {
    const project = await deleteProject(req.params.id);
    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }
    await cache.del(`projects:${req.user.id}:${req.user.role}`);
    await eventProducer.publish('project-events', {
      type: 'project.deleted',
      resource: 'project',
      resourceId: project.id,
      user: req.user.email,
      userId: req.user.id,
      data: project
    });
    res.json({ message: 'Project deleted successfully' });
  } catch (error) {
    console.error('Delete project error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;