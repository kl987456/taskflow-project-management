const { query } = require('../config/database');

/**
 * Gate by global role (admin / member).
 * Usage: router.post('/', requireRole('admin'), handler)
 */
function requireRole(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Insufficient permissions' });
    }
    next();
  };
}

/**
 * Confirm that req.user is either a global admin OR a member of the project
 * referenced in req.params.projectId.
 */
async function requireProjectAccess(req, res, next) {
  try {
    if (req.user.role === 'admin') return next();

    const projectId = req.params.projectId || req.params.id;
    const result = await query(
      'SELECT 1 FROM project_members WHERE project_id = $1 AND user_id = $2',
      [projectId, req.user.id]
    );

    if (result.rowCount === 0) {
      return res.status(403).json({ error: 'You are not a member of this project' });
    }
    next();
  } catch (err) {
    next(err);
  }
}

/**
 * Confirm that req.user is either a global admin OR a project-level admin
 * for the project referenced in req.params.projectId / req.params.id.
 */
async function requireProjectAdmin(req, res, next) {
  try {
    if (req.user.role === 'admin') return next();

    const projectId = req.params.projectId || req.params.id;
    const result = await query(
      `SELECT role FROM project_members
       WHERE project_id = $1 AND user_id = $2`,
      [projectId, req.user.id]
    );

    if (result.rowCount === 0 || result.rows[0].role !== 'admin') {
      return res.status(403).json({ error: 'Project admin access required' });
    }
    next();
  } catch (err) {
    next(err);
  }
}

module.exports = { requireRole, requireProjectAccess, requireProjectAdmin };
