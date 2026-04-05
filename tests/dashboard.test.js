require('./setup');
const request = require('supertest');
const app = require('../src/app');
const { closeDb, getDb } = require('../src/config/database');
const bcrypt = require('bcryptjs');

afterAll(() => closeDb());

let analystToken, viewerToken;

beforeAll(async () => {
  const db = getDb();
  const hash = (p) => bcrypt.hashSync(p, 10);

  db.prepare(`INSERT OR IGNORE INTO users (name, email, password, role) VALUES (?, ?, ?, ?)`).run('Analyst', 'da@t.com', hash('pass'), 'analyst');
  db.prepare(`INSERT OR IGNORE INTO users (name, email, password, role) VALUES (?, ?, ?, ?)`).run('Viewer',  'dv@t.com', hash('pass'), 'viewer');

  const login = async (email) => {
    const r = await request(app).post('/api/auth/login').send({ email, password: 'pass' });
    return r.body.token;
  };

  analystToken = await login('da@t.com');
  viewerToken  = await login('dv@t.com');

  const analystId = db.prepare(`SELECT id FROM users WHERE email = 'da@t.com'`).get().id;
  db.prepare(`INSERT OR IGNORE INTO records (amount, type, category, date, created_by) VALUES (?, ?, ?, ?, ?)`).run(5000, 'income',  'salary',    '2024-01-01', analystId);
  db.prepare(`INSERT OR IGNORE INTO records (amount, type, category, date, created_by) VALUES (?, ?, ?, ?, ?)`).run(200,  'expense', 'food',      '2024-01-05', analystId);
  db.prepare(`INSERT OR IGNORE INTO records (amount, type, category, date, created_by) VALUES (?, ?, ?, ?, ?)`).run(100,  'expense', 'transport', '2024-01-10', analystId);
});

describe('Dashboard', () => {
  test('GET /api/dashboard/summary — analyst can access', async () => {
    const res = await request(app)
      .get('/api/dashboard/summary')
      .set('Authorization', `Bearer ${analystToken}`);
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('total_income');
    expect(res.body).toHaveProperty('total_expenses');
    expect(res.body).toHaveProperty('net_balance');
  });

  test('GET /api/dashboard/summary — viewer cannot access', async () => {
    const res = await request(app)
      .get('/api/dashboard/summary')
      .set('Authorization', `Bearer ${viewerToken}`);
    expect(res.status).toBe(403);
  });

  test('GET /api/dashboard/categories — returns category breakdown', async () => {
    const res = await request(app)
      .get('/api/dashboard/categories')
      .set('Authorization', `Bearer ${analystToken}`);
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.categories)).toBe(true);
  });

  test('GET /api/dashboard/recent — returns recent activity', async () => {
    const res = await request(app)
      .get('/api/dashboard/recent?limit=5')
      .set('Authorization', `Bearer ${analystToken}`);
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.activity)).toBe(true);
  });

  test('GET /api/dashboard/trends/monthly — returns monthly trends', async () => {
    const res = await request(app)
      .get('/api/dashboard/trends/monthly')
      .set('Authorization', `Bearer ${analystToken}`);
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.trends)).toBe(true);
    expect(res.body.trends[0]).toHaveProperty('month');
    expect(res.body.trends[0]).toHaveProperty('income');
    expect(res.body.trends[0]).toHaveProperty('expenses');
  });

  test('GET /api/dashboard/trends/weekly — returns weekly trends', async () => {
    const res = await request(app)
      .get('/api/dashboard/trends/weekly')
      .set('Authorization', `Bearer ${analystToken}`);
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.trends)).toBe(true);
  });
});
