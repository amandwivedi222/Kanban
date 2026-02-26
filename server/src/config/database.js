import pkg from 'pg';
const { Pool } = pkg;
import dotenv from 'dotenv';

dotenv.config();


const pool = new Pool({
  connectionString: process.env.POSTGRES_URI,
  ssl: { rejectUnauthorized: false }
});

// User operations
export async function findUserByEmail(email) {
  const res = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
  return res.rows[0];
}

export async function findUserById(id) {
  const res = await pool.query('SELECT * FROM users WHERE id = $1', [id]);
  return res.rows[0];
}

export async function createUser({ username, email, password, role }) {
  const res = await pool.query(
    `INSERT INTO users (username, email, password_hash, role, created_at)
     VALUES ($1, $2, $3, $4, NOW())
     RETURNING *`,
    [username, email, password, role]
  );
  return res.rows[0];
}

// Project operations
export async function getProjects(userId, userRole, username, email) {
  let query = 'SELECT * FROM projects';
  let params = [];
  if (userRole !== 'admin') {
    query = `
      SELECT DISTINCT p.*
      FROM projects p
      LEFT JOIN tasks t ON t.project_id = p.id
      WHERE p.created_by = $1 OR t.assignee = $2 OR t.assignee = $3
    `;
    params = [userId, username, email];
  }
  const res = await pool.query(query, params);
  return res.rows;
}

export async function getProjectById(id) {
  const res = await pool.query('SELECT * FROM projects WHERE id = $1', [id]);
  return res.rows[0];
}

export async function createProject({ name, description, status, createdBy }) {
  const res = await pool.query(
    `INSERT INTO projects (name, description, status, created_by, created_at, updated_at)
     VALUES ($1, $2, $3, $4, NOW(), NOW())
     RETURNING *`,
    [name, description, status, createdBy]
  );
  return res.rows[0];
}

export async function updateProject(id, updateData) {
  const fields = [];
  const values = [];
  let idx = 1;
  for (const key in updateData) {
    fields.push(`${key} = $${idx}`);
    values.push(updateData[key]);
    idx++;
  }
  values.push(new Date());
  fields.push(`updated_at = $${idx}`);
  idx++;
  values.push(id);
  const query = `UPDATE projects SET ${fields.join(', ')} WHERE id = $${idx} RETURNING *`;
  const res = await pool.query(query, values);
  return res.rows[0];
}

export async function deleteProject(id) {
  // Delete associated tasks first
  await pool.query('DELETE FROM tasks WHERE project_id = $1', [id]);
  const res = await pool.query('DELETE FROM projects WHERE id = $1 RETURNING *', [id]);
  return res.rows[0];
}

// Task operations
export async function getTasks(projectId, user) {
  if (user && user.role !== 'admin') {
    // Show tasks where user is creator or assignee (by username or email)
    const res = await pool.query(
      `SELECT id, title, description, status, priority, type, assignee, story_points, labels, due_date, parent_task_id, project_id, created_by, created_at, updated_at
       FROM tasks
       WHERE project_id = $1 AND (created_by = $2 OR assignee = $3 OR assignee = $4)
       UNION
       SELECT id, title, description, status, NULL as priority, 'task' as type, assignee, NULL as story_points, NULL as labels, due_date, task_id as parent_task_id, NULL as project_id, NULL as created_by, created_at, updated_at
       FROM subtasks
       WHERE task_id IN (SELECT id FROM tasks WHERE project_id = $1) AND (assignee = $3 OR assignee = $4)`,
      [projectId, user.id, user.username, user.email]
    );
    return res.rows;
  } else {
    const res = await pool.query('SELECT * FROM tasks WHERE project_id = $1', [projectId]);
    return res.rows;
  }
}

export async function getTaskById(id) {
  const res = await pool.query('SELECT * FROM tasks WHERE id = $1', [id]);
  return res.rows[0];
}

export async function createTask(taskData) {
  const {
    title, description, status, priority, type, assignee, storyPoints, labels, dueDate, parentTaskId, projectId, createdBy
  } = taskData;
  const res = await pool.query(
    `INSERT INTO tasks (title, description, status, priority, type, assignee, story_points, labels, due_date, parent_task_id, project_id, created_by, created_at, updated_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, NOW(), NOW())
     RETURNING *`,
    [title, description, status, priority, type, assignee, storyPoints, labels, dueDate, parentTaskId, projectId, createdBy]
  );
  return res.rows[0];
}

export async function updateTask(id, updateData) {
  const fields = [];
  const values = [];
  let idx = 1;
  for (const key in updateData) {
    fields.push(`${key} = $${idx}`);
    values.push(updateData[key]);
    idx++;
  }
  values.push(new Date());
  fields.push(`updated_at = $${idx}`);
  idx++;
  values.push(id);
  const query = `UPDATE tasks SET ${fields.join(', ')} WHERE id = $${idx} RETURNING *`;
  const res = await pool.query(query, values);
  return res.rows[0];
}

export async function deleteTask(id) {
  // Delete subtasks first
  await pool.query('DELETE FROM tasks WHERE parent_task_id = $1', [id]);
  const res = await pool.query('DELETE FROM tasks WHERE id = $1 RETURNING *', [id]);
  return res.rows[0];
}

// Subtask operations (new subtasks table)
export async function getSubtasksByTaskId(taskId, user) {
  if (user && user.role !== 'admin') {
    // Show subtasks where user is assignee (by username or email)
    const res = await pool.query(
      'SELECT * FROM subtasks WHERE task_id = $1 AND (assignee = $2 OR assignee = $3)',
      [taskId, user.username, user.email]
    );
    return res.rows;
  } else {
    const res = await pool.query('SELECT * FROM subtasks WHERE task_id = $1', [taskId]);
    return res.rows;
  }
}

export async function getSubtaskById(id) {
  const res = await pool.query('SELECT * FROM subtasks WHERE id = $1', [id]);
  return res.rows[0];
}

export async function createSubtask({ taskId, title, description, status, assignee, due_date }) {
  const res = await pool.query(
    `INSERT INTO subtasks (task_id, title, description, status, assignee, due_date, created_at, updated_at)
     VALUES ($1, $2, $3, $4, $5, $6, NOW(), NOW())
     RETURNING *`,
    [taskId, title, description, status, assignee, due_date]
  );
  return res.rows[0];
}

export async function updateSubtask(id, updateData) {
  const fields = [];
  const values = [];
  let idx = 1;
  for (const key in updateData) {
    if (key === 'labels') continue; // skip labels for subtasks
    fields.push(`${key} = $${idx}`);
    values.push(updateData[key]);
    idx++;
  }
  values.push(new Date());
  fields.push(`updated_at = $${idx}`);
  idx++;
  values.push(id);
  const query = `UPDATE subtasks SET ${fields.join(', ')} WHERE id = $${idx} RETURNING *`;
  const res = await pool.query(query, values);
  return res.rows[0];
}

export async function deleteSubtask(id) {
  const res = await pool.query('DELETE FROM subtasks WHERE id = $1 RETURNING *', [id]);
  return res.rows[0];
}