const { validationResult } = require('express-validator');

/**
 * Run after express-validator rules. Collect all errors and return 422 if any.
 * This keeps controllers clean — they can assume input is valid.
 */
function validate(req, res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(422).json({
      error: 'Validation failed',
      details: errors.array().map((e) => ({ field: e.path, message: e.msg })),
    });
  }
  next();
}

module.exports = { validate };
