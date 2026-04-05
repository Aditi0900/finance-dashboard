const { getDb } = require('../config/database');

function buildFilters({ type, category, dateFrom, dateTo }) {
  const conditions = ['r.deleted_at IS NULL'];
  const params = [];

  if (type)     { conditions.push('r.type = ?');     params.push(type); }
  if (category) { conditions.push('r.category = ?'); params.push(category); }
  if (dateFrom) { conditions.push('r.date >= ?');    params.push(dateFrom); }
  if (dateTo)   { conditions.push('r.date <= ?');    params.push(dateTo); }

  return { where: conditions.join(' AND '), params };
}

function listRecords({ type, category, dateFrom, dateTo, page = 1, limit = 20 } = {}) {
  const { where, params } = buildFilters({ type, category, dateFrom, dateTo });
  const offset = (page - 1) * limit;

  const rows = getDb().prepare(`
    SELECT r.*, u.name AS created_by_name
    FROM records r
    JOIN users u ON u.id = r.created_by
    WHERE ${where}
    ORDER BY r.date DESC, r.id DESC
    LIMIT ? OFFSET ?
  `).all(...params, limit, offset);

  const total = getDb()
    .prepare(`SELECT COUNT(*) as count FROM records r WHERE ${where}`)
    .get(...params).count;

  return { rows, total, page, limit };
}

function findById(id) {
  return getDb().prepare(`
    SELECT r.*, u.name AS created_by_name
    FROM records r
    JOIN users u ON u.id = r.created_by
    WHERE r.id = ? AND r.deleted_at IS NULL
  `).get(id);
}

function createRecord({ amount, type, category, date, notes, created_by }) {
  const result = getDb().prepare(`
    INSERT INTO records (amount, type, category, date, notes, created_by)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(amount, type, category, date, notes || null, created_by);
  return findById(result.lastInsertRowid);
}

function updateRecord(id, fields) {
  const allowed = ['amount', 'type', 'category', 'date', 'notes'];
  const updates = Object.keys(fields)
    .filter(k => allowed.includes(k) && fields[k] !== undefined)
    .map(k => `${k} = ?`);

  if (!updates.length) return findById(id);

  updates.push(`updated_at = datetime('now')`);
  const values = Object.keys(fields)
    .filter(k => allowed.includes(k) && fields[k] !== undefined)
    .map(k => fields[k]);

  getDb()
    .prepare(`UPDATE records SET ${updates.join(', ')} WHERE id = ? AND deleted_at IS NULL`)
    .run(...values, id);

  return findById(id);
}

function softDeleteRecord(id) {
  return getDb()
    .prepare(`UPDATE records SET deleted_at = datetime('now') WHERE id = ? AND deleted_at IS NULL`)
    .run(id);
}

function getSummary() {
  return getDb().prepare(`
    SELECT
      COALESCE(SUM(CASE WHEN type = 'income'  THEN amount ELSE 0 END), 0) AS total_income,
      COALESCE(SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END), 0) AS total_expenses,
      COALESCE(SUM(CASE WHEN type = 'income'  THEN amount
                        WHEN type = 'expense' THEN -amount END), 0)       AS net_balance,
      COUNT(*) AS total_records
    FROM records
    WHERE deleted_at IS NULL
  `).get();
}

function getCategoryTotals() {
  return getDb().prepare(`
    SELECT category, type,
           COALESCE(SUM(amount), 0) AS total,
           COUNT(*) AS count
    FROM records
    WHERE deleted_at IS NULL
    GROUP BY category, type
    ORDER BY total DESC
  `).all();
}

function getRecentActivity(limit = 10) {
  return getDb().prepare(`
    SELECT r.id, r.amount, r.type, r.category, r.date, r.notes, u.name AS created_by_name
    FROM records r
    JOIN users u ON u.id = r.created_by
    WHERE r.deleted_at IS NULL
    ORDER BY r.created_at DESC
    LIMIT ?
  `).all(limit);
}

function getMonthlyTrends() {
  return getDb().prepare(`
    SELECT
      strftime('%Y-%m', date) AS month,
      COALESCE(SUM(CASE WHEN type = 'income'  THEN amount ELSE 0 END), 0) AS income,
      COALESCE(SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END), 0) AS expenses,
      COALESCE(SUM(CASE WHEN type = 'income'  THEN amount
                        WHEN type = 'expense' THEN -amount END), 0)       AS net
    FROM records
    WHERE deleted_at IS NULL
    GROUP BY month
    ORDER BY month DESC
    LIMIT 12
  `).all();
}

function getWeeklyTrends() {
  return getDb().prepare(`
    SELECT
      strftime('%Y-W%W', date) AS week,
      COALESCE(SUM(CASE WHEN type = 'income'  THEN amount ELSE 0 END), 0) AS income,
      COALESCE(SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END), 0) AS expenses,
      COALESCE(SUM(CASE WHEN type = 'income'  THEN amount
                        WHEN type = 'expense' THEN -amount END), 0)       AS net
    FROM records
    WHERE deleted_at IS NULL
    GROUP BY week
    ORDER BY week DESC
    LIMIT 12
  `).all();
}

module.exports = {
  listRecords, findById, createRecord, updateRecord, softDeleteRecord,
  getSummary, getCategoryTotals, getRecentActivity, getMonthlyTrends, getWeeklyTrends,
};
