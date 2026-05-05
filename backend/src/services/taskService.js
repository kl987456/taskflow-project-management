const { query } = require('../config/database');
const { parsePagination, paginatedResponse } = require('../utils/pagination');
const activityService = require('./activityService');

async function listTasks(projectId, userId, userRole, queryParams) {
  const { page, limit, offset } = parsePagination(queryParams);
  const { status, priority, assigneeId, search, overdue } = queryParams;

  const params = [projectId];
  const conditions = ['t.project_id = $1'];

  if (status) {
    params.push(status);
    conditions.push(`t.status = $${params.length}`);
  }

  if (priority) {
    params.push(priority);
    conditions.push(`t.priority = $${params.length}`);
  }

  if (assigneeId) {
    params.push(assigneeId);
    conditions.push(`t.assignee_id = $${params.length}`);
  }

  if (search) {
    params.push(`%${search}%`);
    conditions.push(`(t.title ILIKE $${params.length} OR t.description ILIKE $${params.length})`);
  }

  if (overdue === 'true') {
    conditions.push(`t.due_date < CURRENT_DATE AND t.status != 'completed'`);
  }

  const where = `WHERE ${conditions.join(' AND ')}`;

  const baseQuery = `
    FROM tasks t
    LEFT JOIN users a ON a.id = t.assignee_id
    LEFT JOIN users c ON c.id = t.created_by
    ${where}
  `;

  const dataQuery = `
    SELECT
      t.*,
      a.name  AS assignee_name,
      a.email AS assignee_email,
      c.name  AS created_by_name,
      CASE WHEN t.due_date < CURRENT_DATE AND t.status != 'completed' THEN true ELSE false END AS is_overdue
    ${baseQuery}
    ORDER BY
      CASE t.priority WHEN 'high' THEN 1 WHEN 'medium' THEN 2 ELSE 3 END,
      t.due_date ASC NULLS LAST,
      t.created_at DESC
    LIMIT $${params.length + 1} OFFSET $${params.length + 2}
  `;

  const countQuery = `SELECT COUNT(*) AS total ${baseQuery}`;

  const [data, count] = await Promise.all([
    query(dataQuery, [...params, limit, offset]),
    query(countQuery, params),
  ]);

  return paginatedResponse(data.rows, parseInt(count.rows[0].total, 10), { page, limit });
}

async function getTaskById(taskId) {
  const result = await query(
    `SELECT
       t.*,
       a.name  AS assignee_name,
       a.email AS assignee_email,
       c.name  AS created_by_name,
       p.name  AS project_name,
       CASE WHEN t.due_date < CURRENT_DATE AND t.status != 'completed' THEN true ELSE false END AS is_overdue
     FROM tasks t
     LEFT JOIN users a ON a.id = t.assignee_id
     LEFT JOIN users c ON c.id = t.created_by
     LEFT JOIN projects p ON p.id = t.project_id
     WHERE t.id = $1`,
    [taskId]
  );

  if (result.rowCount === 0) {
    const err = new Error('Task not found');
    err.status = 404;
    throw err;
  }

  return result.rows[0];
}

async function createTask(projectId, data, creatorId) {
  const { title, description, status, priority, assigneeId, dueDate } = data;

  // If assigning to someone, verify they are a project member
  if (assigneeId) {
    await assertProjectMember(projectId, assigneeId);
  }

  const result = await query(
    `INSERT INTO tasks (title, description, status, priority, project_id, assignee_id, created_by, due_date)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
     RETURNING *`,
    [
      title,
      description || null,
      status || 'pending',
      priority || 'medium',
      projectId,
      assigneeId || null,
      creatorId,
      dueDate || null,
    ]
  );

  const task = result.rows[0];
  await activityService.log(creatorId, 'created', 'task', task.id, { title, projectId });

  return task;
}

async function updateTask(taskId, updates, userId) {
  const allowed = ['title', 'description', 'status', 'priority', 'assignee_id', 'due_date'];

  // Map camelCase to snake_case for DB
  const fieldMap = {
    title: 'title',
    description: 'description',
    status: 'status',
    priority: 'priority',
    assigneeId: 'assignee_id',
    dueDate: 'due_date',
  };

  const fields = [];
  const values = [];

  for (const [key, col] of Object.entries(fieldMap)) {
    if (key in updates) {
      fields.push(`${col} = $${fields.length + 2}`);
      values.push(updates[key]);
    }
  }

  if (fields.length === 0) {
    const err = new Error('No valid fields to update');
    err.status = 400;
    throw err;
  }

  // If changing assignee, verify they are in the project
  if ('assigneeId' in updates && updates.assigneeId) {
    const task = await getTaskById(taskId);
    await assertProjectMember(task.project_id, updates.assigneeId);
  }

  const result = await query(
    `UPDATE tasks SET ${fields.join(', ')} WHERE id = $1 RETURNING *`,
    [taskId, ...values]
  );

  if (result.rowCount === 0) {
    const err = new Error('Task not found');
    err.status = 404;
    throw err;
  }

  await activityService.log(userId, 'updated', 'task', taskId, updates);

  return result.rows[0];
}

async function deleteTask(taskId, userId) {
  const result = await query(
    'DELETE FROM tasks WHERE id = $1 RETURNING id, title',
    [taskId]
  );

  if (result.rowCount === 0) {
    const err = new Error('Task not found');
    err.status = 404;
    throw err;
  }

  await activityService.log(userId, 'deleted', 'task', taskId, {
    title: result.rows[0].title,
  });
}

async function getMyTasks(userId, queryParams) {
  const { page, limit, offset } = parsePagination(queryParams);
  const { status, priority, overdue } = queryParams;

  const params = [userId];
  const conditions = ['t.assignee_id = $1'];

  if (status) {
    params.push(status);
    conditions.push(`t.status = $${params.length}`);
  }
  if (priority) {
    params.push(priority);
    conditions.push(`t.priority = $${params.length}`);
  }
  if (overdue === 'true') {
    conditions.push(`t.due_date < CURRENT_DATE AND t.status != 'completed'`);
  }

  const where = `WHERE ${conditions.join(' AND ')}`;

  const dataQuery = `
    SELECT
      t.*,
      p.name AS project_name,
      CASE WHEN t.due_date < CURRENT_DATE AND t.status != 'completed' THEN true ELSE false END AS is_overdue
    FROM tasks t
    JOIN projects p ON p.id = t.project_id
    ${where}
    ORDER BY t.due_date ASC NULLS LAST, t.created_at DESC
    LIMIT $${params.length + 1} OFFSET $${params.length + 2}
  `;

  const countQuery = `
    SELECT COUNT(*) AS total FROM tasks t ${where}
  `;

  const [data, count] = await Promise.all([
    query(dataQuery, [...params, limit, offset]),
    query(countQuery, params),
  ]);

  return paginatedResponse(data.rows, parseInt(count.rows[0].total, 10), { page, limit });
}

async function assertProjectMember(projectId, userId) {
  const r = await query(
    'SELECT 1 FROM project_members WHERE project_id = $1 AND user_id = $2',
    [projectId, userId]
  );
  if (r.rowCount === 0) {
    const err = new Error('Assignee is not a member of this project');
    err.status = 400;
    throw err;
  }
}

module.exports = { listTasks, getTaskById, createTask, updateTask, deleteTask, getMyTasks };
