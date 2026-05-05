const { query } = require('../config/database');

async function getStats(userId, userRole) {
  const isAdmin = userRole === 'admin';

  // Task statistics
  const taskStatsQuery = isAdmin
    ? `SELECT
         COUNT(*)                                              AS total,
         COUNT(*) FILTER (WHERE status = 'pending')           AS pending,
         COUNT(*) FILTER (WHERE status = 'in_progress')       AS in_progress,
         COUNT(*) FILTER (WHERE status = 'completed')         AS completed,
         COUNT(*) FILTER (WHERE due_date < CURRENT_DATE
                            AND status != 'completed')        AS overdue
       FROM tasks`
    : `SELECT
         COUNT(*)                                              AS total,
         COUNT(*) FILTER (WHERE status = 'pending')           AS pending,
         COUNT(*) FILTER (WHERE status = 'in_progress')       AS in_progress,
         COUNT(*) FILTER (WHERE status = 'completed')         AS completed,
         COUNT(*) FILTER (WHERE due_date < CURRENT_DATE
                            AND status != 'completed')        AS overdue
       FROM tasks
       WHERE assignee_id = $1`;

  const projectStatsQuery = isAdmin
    ? `SELECT
         COUNT(*)                                         AS total,
         COUNT(*) FILTER (WHERE status = 'active')        AS active,
         COUNT(*) FILTER (WHERE status = 'completed')     AS completed
       FROM projects`
    : `SELECT
         COUNT(*)                                         AS total,
         COUNT(*) FILTER (WHERE p.status = 'active')     AS active,
         COUNT(*) FILTER (WHERE p.status = 'completed')  AS completed
       FROM projects p
       JOIN project_members pm ON pm.project_id = p.id
       WHERE pm.user_id = $1`;

  const params = isAdmin ? [] : [userId];

  const [taskStats, projectStats] = await Promise.all([
    query(taskStatsQuery, params),
    query(projectStatsQuery, params),
  ]);

  // Overdue tasks with details (limited to 10 for dashboard widget)
  const overdueQuery = isAdmin
    ? `SELECT t.id, t.title, t.due_date, t.priority, p.name AS project_name,
              u.name AS assignee_name
       FROM tasks t
       JOIN projects p ON p.id = t.project_id
       LEFT JOIN users u ON u.id = t.assignee_id
       WHERE t.due_date < CURRENT_DATE AND t.status != 'completed'
       ORDER BY t.due_date ASC
       LIMIT 10`
    : `SELECT t.id, t.title, t.due_date, t.priority, p.name AS project_name
       FROM tasks t
       JOIN projects p ON p.id = t.project_id
       WHERE t.assignee_id = $1 AND t.due_date < CURRENT_DATE AND t.status != 'completed'
       ORDER BY t.due_date ASC
       LIMIT 10`;

  const overdue = await query(overdueQuery, params);

  // Member count (admin only)
  let memberCount = null;
  if (isAdmin) {
    const mc = await query(`SELECT COUNT(*) AS total FROM users WHERE is_active = true`);
    memberCount = parseInt(mc.rows[0].total, 10);
  }

  return {
    tasks: {
      total:       parseInt(taskStats.rows[0].total,       10),
      pending:     parseInt(taskStats.rows[0].pending,     10),
      inProgress:  parseInt(taskStats.rows[0].in_progress, 10),
      completed:   parseInt(taskStats.rows[0].completed,   10),
      overdue:     parseInt(taskStats.rows[0].overdue,     10),
    },
    projects: {
      total:     parseInt(projectStats.rows[0].total,     10),
      active:    parseInt(projectStats.rows[0].active,    10),
      completed: parseInt(projectStats.rows[0].completed, 10),
    },
    overdueTasks: overdue.rows,
    memberCount,
  };
}

module.exports = { getStats };
