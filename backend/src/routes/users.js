const { Router } = require('express');
const { param } = require('express-validator');
const controller = require('../controllers/userController');
const { authenticate } = require('../middleware/auth');
const { requireRole } = require('../middleware/rbac');
const { validate } = require('../middleware/validate');

const router = Router();

router.use(authenticate);

// Admin: list all users
router.get('/', requireRole('admin'), controller.listUsers);

router
  .route('/:id')
  .get([param('id').isUUID()], validate, controller.getUser)
  .put([param('id').isUUID()], validate, controller.updateUser);

module.exports = router;
