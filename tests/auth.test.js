require('./setup');
const request = require('supertest');
const app = require('../src/app');
const { closeDb } = require('../src/config/database');

afterAll(() => closeDb());

describe('Auth', () => {
  let adminToken;

  beforeAll(async () => {
    const bcrypt = require('bcryptjs');
    const { getDb } = require('../src/config/database');
    const hash = bcrypt.hashSync('Admin@123', 10);
    getDb().prepare(
      `INSERT OR IGNORE INTO users (name, email, password, role) VALUES (?, ?, ?, ?)`
    ).run('Admin', 'admin@test.com', hash, 'admin');

    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin@test.com', password: 'Admin@123' });
    adminToken = res.body.token;
  });

  test('POST /api/auth/login — success', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin@test.com', password: 'Admin@123' });
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('token');
    expect(res.body.user.role).toBe('admin');
  });

  test('POST /api/auth/login — wrong password', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin@test.com', password: 'wrong' });
    expect(res.status).toBe(401);
  });

  test('POST /api/auth/register — admin creates viewer', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'New User', email: 'newuser@test.com', password: 'pass123', role: 'viewer' });
    expect(res.status).toBe(201);
    expect(res.body.user.role).toBe('viewer');
  });

  test('POST /api/auth/register — duplicate email', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'New User', email: 'newuser@test.com', password: 'pass123' });
    expect(res.status).toBe(409);
  });

  test('GET /api/auth/me — returns current user', async () => {
    const res = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    expect(res.body.user.email).toBe('admin@test.com');
  });

  test('GET /api/auth/me — no token returns 401', async () => {
    const res = await request(app).get('/api/auth/me');
    expect(res.status).toBe(401);
  });
});
