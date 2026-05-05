const { Router } = require('express');
const { getStats } = require('../services/dashboardService');
const { getRecentActivity } = require('../services/activityService');
const { authenticate } = require('../middleware/auth');

const router = Router();

router.use(authenticate);

router.get('/stats', async (req, res, next) => {
  try {
    const stats = await getStats(req.user.id, req.user.role);
    res.json(stats);
  } catch (err) {
    next(err);
  }
});

router.get('/activity', async (req, res, next) => {
  try {
    const filters = req.user.role === 'admin' ? {} : { userId: req.user.id };
    const activity = await getRecentActivity(filters, 20);
    res.json({ activity });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
