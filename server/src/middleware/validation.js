export const validateProject = (req, res, next) => {
  const { name, description } = req.body;
  
  if (!name || name.trim().length === 0) {
    return res.status(400).json({ error: 'Project name is required' });
  }
  
  if (name.length > 100) {
    return res.status(400).json({ error: 'Project name must be less than 100 characters' });
  }
  
  if (description && description.length > 1000) {
    return res.status(400).json({ error: 'Description must be less than 1000 characters' });
  }
  
  next();
};

export const validateTask = (req, res, next) => {
  const { title, description, status, priority, type } = req.body;
  
  if (!title || title.trim().length === 0) {
    return res.status(400).json({ error: 'Task title is required' });
  }
  
  if (title.length > 200) {
    return res.status(400).json({ error: 'Task title must be less than 200 characters' });
  }
  
  if (description && description.length > 2000) {
    return res.status(400).json({ error: 'Description must be less than 2000 characters' });
  }
  
  const validStatuses = ['todo', 'in-progress', 'done'];
  if (status && !validStatuses.includes(status)) {
    return res.status(400).json({ error: 'Invalid status' });
  }
  
  const validPriorities = ['low', 'medium', 'high'];
  if (priority && !validPriorities.includes(priority)) {
    return res.status(400).json({ error: 'Invalid priority' });
  }
  
  const validTypes = ['story', 'task', 'bug', 'epic'];
  if (type && !validTypes.includes(type)) {
    return res.status(400).json({ error: 'Invalid task type' });
  }
  
  next();
};