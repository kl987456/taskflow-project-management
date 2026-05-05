const { Router } = require('express');
const { body, param } = require('express-validator');
const controller = require('../controllers/taskController');
const { authenticate } = require('../middleware/auth');
const { validate } = require('../middleware/validate');

const router = Router();

router.use(authenticate);

const uuidParam = param('id').isUUID().withMessage('id must be a valid UUID');

// Authenticated user's own tasks
router.get('/my-tasks', controller.getMyTasks);

router
  .route('/:id')
  .get([uuidParam], validate, controller.getTask)
  .put(
    [uuidParam],
    validate,
    [
      body('title').optional().trim().notEmpty().isLength({ max: 300 }),
      body('description').optional().isString(),
      body('status').optional().isIn(['pending', 'in_progress', 'completed']),
      body('priority').optional().isIn(['low', 'medium', 'high']),
      body('assigneeId').optional({ nullable: true }).isUUID(),
      body('dueDate').optional({ nullable: true }).isISO8601(),
    ],
    validate,
    controller.updateTask
  )
  .delete([uuidParam], validate, controller.deleteTask);

module.exports = router;
