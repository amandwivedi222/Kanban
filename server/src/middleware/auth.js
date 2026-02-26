import jwt from 'jsonwebtoken';
import { findUserById, getTaskById, getProjectById } from '../config/database.js';

export const authenticateToken = async (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Access token required' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await findUserById(decoded.userId);
    
    if (!user) {
      return res.status(401).json({ error: 'Invalid token' });
    }

    req.user = user;
    next();
  } catch (error) {
    return res.status(403).json({ error: 'Invalid token' });
  }
};

export const requireRole = (roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Insufficient permissions' });
    }

    next();
  };
};

export const requireOwnership = async (req, res, next) => {
  if (req.user.role === 'admin') {
    return next();
  }

  const resourceId = req.params.id || req.params.projectId;
  let resource;

  if (req.route.path.includes('/tasks')) {
    resource = await getTaskById(resourceId, req.user.tenantId);
  } else {
    resource = await getProjectById(resourceId, req.user.tenantId);
  }

  if (!resource || (resource.created_by !== req.user.id && resource.createdBy !== req.user.id)) {
    return res.status(403).json({ error: 'Access denied' });
  }

  next();
};