/**
 * @swagger
 * tags:
 *   name: Records
 *
 * /records:
 *   get:
 *     tags: [Records]
 *     summary: List records
 *     parameters:
 *       - in: query
 *         name: type
 *         schema:
 *           type: string
 *           enum: [income, expense]
 *       - in: query
 *         name: category
 *         schema:
 *           type: string
 *       - in: query
 *         name: dateFrom
 *         schema:
 *           type: string
 *           format: date
 *       - in: query
 *         name: dateTo
 *         schema:
 *           type: string
 *           format: date
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 20
 *           maximum: 100
 *     responses:
 *       200:
 *         description: Paginated list of records
 *       422:
 *         description: Validation error
 *   post:
 *     tags: [Records]
 *     summary: Create a record (analyst, admin)
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [amount, type, category, date]
 *             properties:
 *               amount:
 *                 type: number
 *                 example: 1500
 *               type:
 *                 type: string
 *                 enum: [income, expense]
 *               category:
 *                 type: string
 *                 example: salary
 *               date:
 *                 type: string
 *                 format: date
 *               notes:
 *                 type: string
 *                 maxLength: 500
 *     responses:
 *       201:
 *         description: Record created
 *       403:
 *         description: Analyst or admin only
 *       422:
 *         description: Validation error
 *
 * /records/{id}:
 *   get:
 *     tags: [Records]
 *     summary: Get a record by ID
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Record object
 *       404:
 *         description: Not found
 *   patch:
 *     tags: [Records]
 *     summary: Update a record (analyst, admin)
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               amount:
 *                 type: number
 *               type:
 *                 type: string
 *                 enum: [income, expense]
 *               category:
 *                 type: string
 *               date:
 *                 type: string
 *                 format: date
 *               notes:
 *                 type: string
 *                 maxLength: 500
 *     responses:
 *       200:
 *         description: Updated record
 *       404:
 *         description: Not found
 *       422:
 *         description: Validation error
 *   delete:
 *     tags: [Records]
 *     summary: Delete a record (admin only, soft delete)
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Record deleted
 *       403:
 *         description: Admin only
 *       404:
 *         description: Not found
 */
const router = require('express').Router();
const { body, query, param } = require('express-validator');
const { validate } = require('../middleware/validate');
const { authenticate, authorize } = require('../middleware/auth');
const recordService = require('../services/recordService');

router.get(
  '/',
  authenticate,
  [
    query('type').optional().isIn(['income', 'expense']),
    query('category').optional().isString(),
    query('dateFrom').optional().isDate().withMessage('dateFrom must be YYYY-MM-DD'),
    query('dateTo').optional().isDate().withMessage('dateTo must be YYYY-MM-DD'),
    query('page').optional().isInt({ min: 1 }).toInt(),
    query('limit').optional().isInt({ min: 1, max: 100 }).toInt(),
  ],
  validate,
  (req, res, next) => {
    try {
      res.json(recordService.listRecords(req.query));
    } catch (err) {
      next(err);
    }
  }
);

router.get(
  '/:id',
  authenticate,
  [param('id').isInt({ min: 1 }).toInt()],
  validate,
  (req, res, next) => {
    try {
      res.json({ record: recordService.getRecord(req.params.id) });
    } catch (err) {
      next(err);
    }
  }
);

router.post(
  '/',
  authenticate,
  authorize('analyst', 'admin'),
  [
    body('amount').isFloat({ gt: 0 }).withMessage('Amount must be a positive number'),
    body('type').isIn(['income', 'expense']).withMessage('Type must be income or expense'),
    body('category').trim().notEmpty().withMessage('Category is required'),
    body('date').isDate().withMessage('Date must be YYYY-MM-DD'),
    body('notes').optional().isString().isLength({ max: 500 }),
  ],
  validate,
  (req, res, next) => {
    try {
      res.status(201).json({ record: recordService.createRecord(req.body, req.user.id) });
    } catch (err) {
      next(err);
    }
  }
);

router.patch(
  '/:id',
  authenticate,
  authorize('analyst', 'admin'),
  [
    param('id').isInt({ min: 1 }).toInt(),
    body('amount').optional().isFloat({ gt: 0 }).withMessage('Amount must be positive'),
    body('type').optional().isIn(['income', 'expense']),
    body('category').optional().trim().notEmpty(),
    body('date').optional().isDate().withMessage('Date must be YYYY-MM-DD'),
    body('notes').optional().isString().isLength({ max: 500 }),
  ],
  validate,
  (req, res, next) => {
    try {
      res.json({ record: recordService.updateRecord(req.params.id, req.body) });
    } catch (err) {
      next(err);
    }
  }
);

router.delete(
  '/:id',
  authenticate,
  authorize('admin'),
  [param('id').isInt({ min: 1 }).toInt()],
  validate,
  (req, res, next) => {
    try {
      recordService.deleteRecord(req.params.id);
      res.json({ message: 'Record deleted' });
    } catch (err) {
      next(err);
    }
  }
);

module.exports = router;
