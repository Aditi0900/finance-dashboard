const { getDb } = require('../config/database');

const SAFE_FIELDS = 'id, name, email, role, status, created_at, updated_at';

function findByEmail(email) {
  return getDb().prepare(`SELECT * FROM users WHERE email = ?`).get(email);
}

function findById(id) {
  return getDb().prepare(`SELECT ${SAFE_FIELDS} FROM users WHERE id = ?`).get(id);
}

function listUsers({ page = 1, limit = 20 } = {}) {
  const offset = (page - 1) * limit;
  const rows  = getDb().prepare(`SELECT ${SAFE_FIELDS} FROM users ORDER BY id LIMIT ? OFFSET ?`).all(limit, offset);
  const total = getDb().prepare(`SELECT COUNT(*) as count FROM users`).get().count;
  return { rows, total, page, limit };
}

function createUser({ name, email, password, role = 'viewer' }) {
  const result = getDb()
    .prepare(`INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)`)
    .run(name, email, password, role);
  return findById(result.lastInsertRowid);
}

function updateUser(id, fields) {
  const allowed = ['name', 'role', 'status'];
  const updates = Object.keys(fields)
    .filter(k => allowed.includes(k) && fields[k] !== undefined)
    .map(k => `${k} = ?`);

  if (!updates.length) return findById(id);

  updates.push(`updated_at = datetime('now')`);
  const values = Object.keys(fields)
    .filter(k => allowed.includes(k) && fields[k] !== undefined)
    .map(k => fields[k]);

  getDb()
    .prepare(`UPDATE users SET ${updates.join(', ')} WHERE id = ?`)
    .run(...values, id);

  return findById(id);
}

module.exports = { findByEmail, findById, listUsers, createUser, updateUser };
