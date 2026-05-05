const { Pool } = require('pg');
const logger = require('../utils/logger');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false,
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 10000,
});

pool.on('error', (err) => {
  logger.error('Unexpected PostgreSQL pool error', { error: err.message });
});

/**
 * Run a parameterised query. Always use this instead of pool.query directly
 * so we get consistent logging and error context.
 */
async function query(text, params) {
  const start = Date.now();
  try {
    const result = await pool.query(text, params);
    const duration = Date.now() - start;
    if (process.env.NODE_ENV !== 'production') {
      logger.debug('Query executed', { duration: `${duration}ms`, rows: result.rowCount });
    }
    return result;
  } catch (err) {
    logger.error('Query error', { error: err.message, query: text });
    throw err;
  }
}

/**
 * Acquire a client for transactions. Caller must call client.release() in a
 * finally block to avoid leaking connections.
 */
async function getClient() {
  return pool.connect();
}

async function testConnection() {
  const client = await pool.connect();
  try {
    await client.query('SELECT 1');
  } finally {
    client.release();
  }
}

module.exports = { query, getClient, testConnection, pool };
