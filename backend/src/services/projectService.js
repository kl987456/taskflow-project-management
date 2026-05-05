const { query, getClient } = require('../config/database');
const { parsePagination, paginatedResponse } = require('../utils/pagination');
const activityService = require('./activityService');

async function listProjects(userId, userRole, queryParams) {
  const { page, limit, offset } = parsePagination(queryParams);
  const { search, status } = queryParams;

  // Admins see all projects; members only see projects they belong to
  const conditions = [];
  const params = [];

  if (userRole !== 'admin') {
    params.push(userId);
    conditions.push(`pm.user_id = $${params.length}`);
  }

  if (status) {
    params.push(status);
    conditions.push(`p.status = $${params.length}`);
  }

  if (search) {
    params.push(`%${search}%`);
    conditions.push(`(p.name ILIKE $${params.length} OR p.description ILIKE $${params.length})`);
  }

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

  const joinClause =
    userRole !== 'admin'
      ? 'JOIN project_members pm ON pm.project_id = p.id'
      : 'LEFT JOIN project_members pm ON pm.project_id = p.id';

  // Distinct to avoid duplicate rows from the join
  const dataQuery = `
    SELECT DISTINCT
      p.id, p.name, p.description, p.status, p.created_at, p.updated_at,
      u.name  AS owner_name,
      u.email AS owner_email,
      (SELECT COUNT(*) FROM tasks t WHERE t.project_id = p.id) AS task_count,
      (SELECT COUNT(*) FROM tasks t WHERE t.project_id = p.id AND t.status = 'completed') AS completed_count,
      (SELECT COUNT(*) FROM project_members pm2 WHERE pm2.project_id = p.id) AS member_count
    FROM projects p
    ${joinClause}
    JOIN users u ON u.id = p.owner_id
    ${where}
    ORDER BY p.created_at DESC
    LIMIT $${params.length + 1} OFFSET $${params.length + 2}
  `;

  const countQuery = `
    SELECT COUNT(DISTINCT p.id) AS total
    FROM projects p
    ${joinClause}
    ${where}
  `;

  const [data, count] = await Promise.all([
    query(dataQuery, [...params, limit, offset]),
    query(countQuery, params),
  ]);

  return paginatedResponse(data.rows, parseInt(count.rows[0].total, 10), { page, limit });
}

async function getProjectById(projectId) {
  const result = await query(
    `SELECT
       p.*,
       u.name  AS owner_name,
       u.email AS owner_email,
       (SELECT COUNT(*) FROM tasks t WHERE t.project_id = p.id)                   AS task_count,
       (SELECT COUNT(*) FROM tasks t WHERE t.project_id = p.id AND t.status = 'completed') AS completed_count,
       (SELECT COUNT(*) FROM project_members pm WHERE pm.project_id = p.id)        AS member_count
     FROM projects p
     JOIN users u ON u.id = p.owner_id
     WHERE p.id = $1`,
    [projectId]
  );
  if (result.rowCount === 0) {
    const err = new Error('Project not found');
    err.status = 404;
    throw err;
  }
  return result.rows[0];
}

async function createProject({ name, description, status = 'active' }, ownerId) {
  const client = await getClient();
  try {
    await client.query('BEGIN');

    const projectResult = await client.query(
      `INSERT INTO projects (name, description, status, owner_id)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [name, description, status, ownerId]
    );

    const project = projectResult.rows[0];

    // Owner is automatically a project admin
    await client.query(
      `INSERT INTO project_members (project_id, user_id, role) VALUES ($1, $2, 'admin')`,
      [project.id, ownerId]
    );

    await client.query('COMMIT');

    await activityService.log(ownerId, 'created', 'project', project.id, { name });

    return project;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

async function updateProject(projectId, updates, userId) {
  const allowed = ['name', 'description', 'status'];
  const fields = Object.keys(updates).filter((k) => allowed.includes(k));

  if (fields.length === 0) {
    const err = new Error('No valid fields to update');
    err.status = 400;
    throw err;
  }

  const setClauses = fields.map((f, i) => `${f} = $${i + 2}`);
  const values = fields.map((f) => updates[f]);

  const result = await query(
    `UPDATE projects SET ${setClauses.join(', ')} WHERE id = $1 RETURNING *`,
    [projectId, ...values]
  );

  if (result.rowCount === 0) {
    const err = new Error('Project not found');
    err.status = 404;
    throw err;
  }

  await activityService.log(userId, 'updated', 'project', projectId, updates);

  return result.rows[0];
}

async function deleteProject(projectId, userId) {
  const result = await query(
    'DELETE FROM projects WHERE id = $1 RETURNING id, name',
    [projectId]
  );

  if (result.rowCount === 0) {
    const err = new Error('Project not found');
    err.status = 404;
    throw err;
  }

  await activityService.log(userId, 'deleted', 'project', projectId, {
    name: result.rows[0].name,
  });
}

async function getMembers(projectId) {
  const result = await query(
    `SELECT u.id, u.name, u.email, u.avatar_url, pm.role, pm.joined_at
     FROM project_members pm
     JOIN users u ON u.id = pm.user_id
     WHERE pm.project_id = $1
     ORDER BY pm.joined_at ASC`,
    [projectId]
  );
  return result.rows;
}

async function addMember(projectId, userId, role = 'member', actorId) {
  // Verify user exists
  const userCheck = await query('SELECT id FROM users WHERE id = $1', [userId]);
  if (userCheck.rowCount === 0) {
    const err = new Error('User not found');
    err.status = 404;
    throw err;
  }

  const result = await query(
    `INSERT INTO project_members (project_id, user_id, role)
     VALUES ($1, $2, $3)
     ON CONFLICT (project_id, user_id) DO UPDATE SET role = EXCLUDED.role
     RETURNING *`,
    [projectId, userId, role]
  );

  await activityService.log(actorId, 'added_member', 'project', projectId, { userId, role });

  return result.rows[0];
}

async function removeMember(projectId, userId, actorId) {
  const result = await query(
    'DELETE FROM project_members WHERE project_id = $1 AND user_id = $2 RETURNING *',
    [projectId, userId]
  );

  if (result.rowCount === 0) {
    const err = new Error('Member not found in project');
    err.status = 404;
    throw err;
  }

  await activityService.log(actorId, 'removed_member', 'project', projectId, { userId });
}

module.exports = {
  listProjects,
  getProjectById,
  createProject,
  updateProject,
  deleteProject,
  getMembers,
  addMember,
  removeMember,
};
