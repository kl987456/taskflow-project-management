const { query } = require('../config/database');
const { parsePagination, paginatedResponse } = require('../utils/pagination');

async function listUsers(req, res, next) {
  try {
    const { page, limit, offset } = parsePagination(req.query);
    const { search, role } = req.query;

    const conditions = ['is_active = true'];
    const params = [];

    if (role) {
      params.push(role);
      conditions.push(`role = $${params.length}`);
    }

    if (search) {
      params.push(`%${search}%`);
      conditions.push(`(name ILIKE $${params.length} OR email ILIKE $${params.length})`);
    }

    const where = `WHERE ${conditions.join(' AND ')}`;

    const [data, count] = await Promise.all([
      query(
        `SELECT id, name, email, role, avatar_url, created_at FROM users ${where}
         ORDER BY name ASC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset]
      ),
      query(`SELECT COUNT(*) AS total FROM users ${where}`, params),
    ]);

    res.json(paginatedResponse(data.rows, parseInt(count.rows[0].total, 10), { page, limit }));
  } catch (err) {
    next(err);
  }
}

async function getUser(req, res, next) {
  try {
    const result = await query(
      'SELECT id, name, email, role, avatar_url, created_at FROM users WHERE id = $1',
      [req.params.id]
    );
    if (result.rowCount === 0) return res.status(404).json({ error: 'User not found' });
    res.json({ user: result.rows[0] });
  } catch (err) {
    next(err);
  }
}

async function updateUser(req, res, next) {
  try {
    // Non-admin users can only edit their own profile
    if (req.user.role !== 'admin' && req.user.id !== req.params.id) {
      return res.status(403).json({ error: 'You can only update your own profile' });
    }

    const allowed = req.user.role === 'admin'
      ? ['name', 'avatar_url', 'role', 'is_active']
      : ['name', 'avatar_url'];

    const fields = [];
    const values = [];

    for (const key of allowed) {
      if (key in req.body) {
        fields.push(`${key} = $${fields.length + 2}`);
        values.push(req.body[key]);
      }
    }

    if (fields.length === 0) {
      return res.status(400).json({ error: 'No valid fields to update' });
    }

    const result = await query(
      `UPDATE users SET ${fields.join(', ')} WHERE id = $1
       RETURNING id, name, email, role, avatar_url, is_active`,
      [req.params.id, ...values]
    );

    if (result.rowCount === 0) return res.status(404).json({ error: 'User not found' });
    res.json({ user: result.rows[0] });
  } catch (err) {
    next(err);
  }
}

module.exports = { listUsers, getUser, updateUser };
