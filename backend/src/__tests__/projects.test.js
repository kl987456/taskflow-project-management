const request = require('supertest');
const app = require('../app');
const { pool } = require('../config/database');

let adminToken;
let memberToken;
let projectId;

const admin  = { name: 'Admin',  email: `admin_${Date.now()}@test.com`,  password: 'Admin1234',  role: 'admin' };
const member = { name: 'Member', email: `member_${Date.now()}@test.com`, password: 'Member1234', role: 'member' };

beforeAll(async () => {
  const [aRes, mRes] = await Promise.all([
    request(app).post('/api/auth/register').send(admin),
    request(app).post('/api/auth/register').send(member),
  ]);
  adminToken  = aRes.body.token;
  memberToken = mRes.body.token;
});

afterAll(async () => {
  await pool.query('DELETE FROM users WHERE email IN ($1, $2)', [admin.email, member.email]);
  await pool.end();
});

describe('Projects API', () => {
  it('admin can create a project', async () => {
    const res = await request(app)
      .post('/api/projects')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'Test Project', description: 'A test project' });
    expect(res.statusCode).toBe(201);
    expect(res.body.project.name).toBe('Test Project');
    projectId = res.body.project.id;
  });

  it('member cannot create a project', async () => {
    const res = await request(app)
      .post('/api/projects')
      .set('Authorization', `Bearer ${memberToken}`)
      .send({ name: 'Unauthorized' });
    expect(res.statusCode).toBe(403);
  });

  it('lists projects for admin', async () => {
    const res = await request(app)
      .get('/api/projects')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.statusCode).toBe(200);
    expect(Array.isArray(res.body.data)).toBe(true);
  });

  it('gets a project by id', async () => {
    const res = await request(app)
      .get(`/api/projects/${projectId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.statusCode).toBe(200);
    expect(res.body.project.id).toBe(projectId);
  });

  it('deletes a project', async () => {
    const res = await request(app)
      .delete(`/api/projects/${projectId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.statusCode).toBe(204);
  });
});
