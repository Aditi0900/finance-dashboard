require('./setup');
const request = require('supertest');
const app = require('../src/app');
const { closeDb, getDb } = require('../src/config/database');
const bcrypt = require('bcryptjs');

afterAll(() => closeDb());

let adminToken, analystToken, viewerToken;

beforeAll(async () => {
  const db = getDb();
  const hash = (p) => bcrypt.hashSync(p, 10);

  db.prepare(`INSERT OR IGNORE INTO users (name, email, password, role) VALUES (?, ?, ?, ?)`).run('Admin',   'a@t.com', hash('pass'), 'admin');
  db.prepare(`INSERT OR IGNORE INTO users (name, email, password, role) VALUES (?, ?, ?, ?)`).run('Analyst', 'b@t.com', hash('pass'), 'analyst');
  db.prepare(`INSERT OR IGNORE INTO users (name, email, password, role) VALUES (?, ?, ?, ?)`).run('Viewer',  'c@t.com', hash('pass'), 'viewer');

  const login = async (email) => {
    const r = await request(app).post('/api/auth/login').send({ email, password: 'pass' });
    return r.body.token;
  };

  adminToken   = await login('a@t.com');
  analystToken = await login('b@t.com');
  viewerToken  = await login('c@t.com');
});

describe('Records CRUD', () => {
  let recordId;

  test('POST /api/records — analyst can create', async () => {
    const res = await request(app)
      .post('/api/records')
      .set('Authorization', `Bearer ${analystToken}`)
      .send({ amount: 1500, type: 'income', category: 'salary', date: '2024-01-15' });
    expect(res.status).toBe(201);
    expect(res.body.record.amount).toBe(1500);
    recordId = res.body.record.id;
  });

  test('POST /api/records — viewer cannot create', async () => {
    const res = await request(app)
      .post('/api/records')
      .set('Authorization', `Bearer ${viewerToken}`)
      .send({ amount: 100, type: 'expense', category: 'food', date: '2024-01-16' });
    expect(res.status).toBe(403);
  });

  test('GET /api/records — viewer can list', async () => {
    const res = await request(app)
      .get('/api/records')
      .set('Authorization', `Bearer ${viewerToken}`);
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.rows)).toBe(true);
  });

  test('GET /api/records — filter by type', async () => {
    const res = await request(app)
      .get('/api/records?type=income')
      .set('Authorization', `Bearer ${viewerToken}`);
    expect(res.status).toBe(200);
    res.body.rows.forEach(r => expect(r.type).toBe('income'));
  });

  test('PATCH /api/records/:id — analyst can update', async () => {
    const res = await request(app)
      .patch(`/api/records/${recordId}`)
      .set('Authorization', `Bearer ${analystToken}`)
      .send({ amount: 2000 });
    expect(res.status).toBe(200);
    expect(res.body.record.amount).toBe(2000);
  });

  test('DELETE /api/records/:id — viewer cannot delete', async () => {
    const res = await request(app)
      .delete(`/api/records/${recordId}`)
      .set('Authorization', `Bearer ${viewerToken}`);
    expect(res.status).toBe(403);
  });

  test('DELETE /api/records/:id — admin can soft delete', async () => {
    const res = await request(app)
      .delete(`/api/records/${recordId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
  });

  test('GET /api/records/:id — deleted record returns 404', async () => {
    const res = await request(app)
      .get(`/api/records/${recordId}`)
      .set('Authorization', `Bearer ${viewerToken}`);
    expect(res.status).toBe(404);
  });
});
