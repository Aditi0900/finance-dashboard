/**
 * @swagger
 * tags:
 *   name: Dashboard
 *   description: Analyst and admin only
 *
 * /dashboard/summary:
 *   get:
 *     tags: [Dashboard]
 *     summary: Financial summary
 *     responses:
 *       200:
 *         description: Total income, expenses, net balance, and record count
 *
 * /dashboard/categories:
 *   get:
 *     tags: [Dashboard]
 *     summary: Totals grouped by category
 *     responses:
 *       200:
 *         description: Array of category totals
 *
 * /dashboard/recent:
 *   get:
 *     tags: [Dashboard]
 *     summary: Recent transactions
 *     parameters:
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 10
 *           maximum: 50
 *     responses:
 *       200:
 *         description: Latest records ordered by date
 *
 * /dashboard/trends/monthly:
 *   get:
 *     tags: [Dashboard]
 *     summary: Monthly trends (last 12 months)
 *     responses:
 *       200:
 *         description: Income, expenses, and net per month
 *
 * /dashboard/trends/weekly:
 *   get:
 *     tags: [Dashboard]
 *     summary: Weekly trends (last 12 weeks)
 *     responses:
 *       200:
 *         description: Income, expenses, and net per week
 */
const router = require('express').Router();
const { query } = require('express-validator');
const { validate } = require('../middleware/validate');
const { authenticate, authorize } = require('../middleware/auth');
const dashboardService = require('../services/dashboardService');

const canView = [authenticate, authorize('analyst', 'admin')];

router.get('/summary', ...canView, (req, res, next) => {
  try {
    res.json(dashboardService.getSummary());
  } catch (err) {
    next(err);
  }
});

router.get('/categories', ...canView, (req, res, next) => {
  try {
    res.json({ categories: dashboardService.getCategoryTotals() });
  } catch (err) {
    next(err);
  }
});

router.get(
  '/recent',
  ...canView,
  [query('limit').optional().isInt({ min: 1, max: 50 }).toInt()],
  validate,
  (req, res, next) => {
    try {
      res.json({ activity: dashboardService.getRecentActivity(req.query.limit) });
    } catch (err) {
      next(err);
    }
  }
);

router.get('/trends/monthly', ...canView, (req, res, next) => {
  try {
    res.json({ trends: dashboardService.getMonthlyTrends() });
  } catch (err) {
    next(err);
  }
});

router.get('/trends/weekly', ...canView, (req, res, next) => {
  try {
    res.json({ trends: dashboardService.getWeeklyTrends() });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
