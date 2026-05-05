const logger = require('../utils/logger');

function notFound(req, res) {
  res.status(404).json({ error: `Route ${req.method} ${req.originalUrl} not found` });
}

// Express recognises a 4-argument function as an error handler
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  // Postgres unique-constraint violation
  if (err.code === '23505') {
    return res.status(409).json({ error: 'A record with those details already exists' });
  }

  // Postgres foreign-key violation
  if (err.code === '23503') {
    return res.status(400).json({ error: 'Referenced resource does not exist' });
  }

  const status = err.status || err.statusCode || 500;
  const message = status < 500 ? err.message : 'Internal server error';

  if (status >= 500) {
    logger.error('Unhandled error', {
      error: err.message,
      stack: err.stack,
      path: req.originalUrl,
      method: req.method,
    });
  }

  res.status(status).json({ error: message });
}

module.exports = { notFound, errorHandler };
