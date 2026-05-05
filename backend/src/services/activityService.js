const { query } = require('../config/database');
const logger = require('../utils/logger');

/**
 * Append an activity log entry. Failures are intentionally swallowed so that
 * a logging bug can never break a real user action.
 */
async function log(userId, action, entityType, entityId, metadata = {}) {
  try {
    await query(
      `INSERT INTO activity_logs (user_id, action, entity_type, entity_id, metadata)
       VALUES ($1, $2, $3, $4, $5)`,
      [userId, action, entityType, entityId, JSON.stringify(metadata)]
    );
  } catch (err) {
    logger.warn('Failed to write activity log', { error: err.message, action, entityType });
  }
}

async function getRecentActivity(filters = {}, limit = 20) {
  const { entityType, entityId, userId } = filters;

  const conditions = [];
  const params = [];

  if (entityType) {
    params.push(entityType);
    conditions.push(`al.entity_type = $${params.length}`);
  }
  if (entityId) {
    params.push(entityId);
    conditions.push(`al.entity_id = $${params.length}`);
  }
  if (userId) {
    params.push(userId);
    conditions.push(`al.user_id = $${params.length}`);
  }

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  params.push(limit);

  const result = await query(
    `SELECT al.*, u.name AS user_name, u.email AS user_email
     FROM activity_logs al
     LEFT JOIN users u ON u.id = al.user_id
     ${where}
     ORDER BY al.created_at DESC
     LIMIT $${params.length}`,
    params
  );

  return result.rows;
}

module.exports = { log, getRecentActivity };
