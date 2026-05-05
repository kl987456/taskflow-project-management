const { Router } = require('express');
const { body, param } = require('express-validator');
const controller = require('../controllers/projectController');
const { authenticate } = require('../middleware/auth');
const { requireRole, requireProjectAccess, requireProjectAdmin } = require('../middleware/rbac');
const { validate } = require('../middleware/validate');

const router = Router();

// All project routes require authentication
router.use(authenticate);

const uuidParam = (name) =>
  param(name).isUUID().withMessage(`${name} must be a valid UUID`);

// List / Create
router
  .route('/')
  .get(controller.listProjects)
  .post(
    requireRole('admin'),
    [
      body('name').trim().notEmpty().withMessage('Project name is required').isLength({ max: 200 }),
      body('description').optional().isString(),
      body('status').optional().isIn(['active', 'completed', 'archived']),
    ],
    validate,
    controller.createProject
  );

// Single project
router
  .route('/:id')
  .get([uuidParam('id')], validate, requireProjectAccess, controller.getProject)
  .put(
    [uuidParam('id')],
    validate,
    requireProjectAdmin,
    [
      body('name').optional().trim().notEmpty().isLength({ max: 200 }),
      body('description').optional().isString(),
      body('status').optional().isIn(['active', 'completed', 'archived']),
    ],
    validate,
    controller.updateProject
  )
  .delete([uuidParam('id')], validate, requireRole('admin'), controller.deleteProject);

// Members
router
  .route('/:id/members')
  .get([uuidParam('id')], validate, requireProjectAccess, controller.getMembers)
  .post(
    [uuidParam('id')],
    validate,
    requireProjectAdmin,
    [
      body('userId').isUUID().withMessage('userId must be a valid UUID'),
      body('role').optional().isIn(['admin', 'member']),
    ],
    validate,
    controller.addMember
  );

router.delete(
  '/:id/members/:userId',
  [uuidParam('id'), uuidParam('userId')],
  validate,
  requireProjectAdmin,
  controller.removeMember
);

// Tasks nested under project
const taskController = require('../controllers/taskController');
const { body: taskBody } = require('express-validator');

router
  .route('/:projectId/tasks')
  .get(
    [param('projectId').isUUID()],
    validate,
    requireProjectAccess,
    taskController.listTasks
  )
  .post(
    [param('projectId').isUUID()],
    validate,
    requireProjectAccess,
    [
      body('title').trim().notEmpty().withMessage('Task title is required').isLength({ max: 300 }),
      body('description').optional().isString(),
      body('status').optional().isIn(['pending', 'in_progress', 'completed']),
      body('priority').optional().isIn(['low', 'medium', 'high']),
      body('assigneeId').optional().isUUID(),
      body('dueDate').optional().isISO8601().withMessage('dueDate must be a valid date'),
    ],
    validate,
    taskController.createTask
  );

module.exports = router;
