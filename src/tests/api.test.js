const request = require('supertest');
const mongoose = require('mongoose');
const { MongoMemoryReplSet } = require('mongodb-memory-server');

const app = require('../app');
const User = require('../models/User');
const Role = require('../models/Role');

let replSet;

beforeAll(async () => {
  process.env.NODE_ENV = 'test';
  process.env.AUTH_ENABLED = 'false';

  replSet = await MongoMemoryReplSet.create({
    replSet: { storageEngine: 'wiredTiger' }
  });
  const uri = replSet.getUri();
  await mongoose.connect(uri, { dbName: 'baitap1_test' });
  await Role.syncIndexes();
  await User.syncIndexes();
});

afterAll(async () => {
  await mongoose.disconnect();
  if (replSet) {
    await replSet.stop();
  }
});

beforeEach(async () => {
  await User.deleteMany({});
  await Role.deleteMany({});
});

describe('Role API', () => {
  test('POST /roles validates required fields', async () => {
    const res = await request(app).post('/roles').send({});
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  test('Role CRUD works with soft delete', async () => {
    const createRes = await request(app).post('/roles').send({
      name: 'Admin',
      description: 'Administrator'
    });
    expect(createRes.status).toBe(201);
    const roleId = createRes.body.data._id;

    const listRes = await request(app).get('/roles');
    expect(listRes.status).toBe(200);
    expect(listRes.body.data.length).toBe(1);

    const getRes = await request(app).get(`/roles/${roleId}`);
    expect(getRes.status).toBe(200);
    expect(getRes.body.data.name).toBe('Admin');

    const updateRes = await request(app).put(`/roles/${roleId}`).send({
      description: 'Admin role'
    });
    expect(updateRes.status).toBe(200);
    expect(updateRes.body.data.description).toBe('Admin role');

    const deleteRes = await request(app).delete(`/roles/${roleId}`);
    expect(deleteRes.status).toBe(200);

    const getAfterDeleteRes = await request(app).get(`/roles/${roleId}`);
    expect(getAfterDeleteRes.status).toBe(404);
  });

  test('DELETE /roles/:id soft deletes associated users in a transaction', async () => {
    const role = await Role.create({ name: 'TempRole' });
    const u1 = await User.create({
      username: 'u1',
      password: 'pass',
      email: 'u1@example.com',
      role: role._id
    });
    const u2 = await User.create({
      username: 'u2',
      password: 'pass',
      email: 'u2@example.com',
      role: role._id
    });

    const res = await request(app).delete(`/roles/${role._id}`);
    expect(res.status).toBe(200);

    const raw1 = await User.collection.findOne({ _id: u1._id });
    const raw2 = await User.collection.findOne({ _id: u2._id });
    expect(raw1.isDeleted).toBe(true);
    expect(raw2.isDeleted).toBe(true);
  });

  test('GET /roles/:id/users supports pagination and sorting', async () => {
    const role = await Role.create({ name: 'UserRole' });
    await User.create({
      username: 'bbb',
      password: 'pass',
      email: 'bbb@example.com',
      role: role._id
    });
    await User.create({
      username: 'aaa',
      password: 'pass',
      email: 'aaa@example.com',
      role: role._id
    });

    const res = await request(app).get(
      `/roles/${role._id}/users?sortBy=username&order=asc&limit=1&page=2`
    );
    expect(res.status).toBe(200);
    expect(res.body.meta.page).toBe(2);
    expect(res.body.meta.limit).toBe(1);
    expect(res.body.meta.total).toBe(2);
    expect(res.body.data.length).toBe(1);
    expect(res.body.data[0].username).toBe('bbb');
  });
});

describe('User API', () => {
  test('POST /users validates required fields', async () => {
    const res = await request(app).post('/users').send({ username: 'x' });
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  test('User CRUD, search, and soft delete work', async () => {
    const role = await Role.create({ name: 'BasicRole' });

    const createRes = await request(app).post('/users').send({
      username: 'testuser',
      password: 'password',
      email: 'test@example.com',
      role: role._id
    });
    expect(createRes.status).toBe(201);
    const userId = createRes.body.data._id;

    const searchRes = await request(app).get('/users?username=test');
    expect(searchRes.status).toBe(200);
    expect(searchRes.body.data.length).toBe(1);
    expect(searchRes.body.data[0].username).toBe('testuser');

    const getRes = await request(app).get(`/users/${userId}`);
    expect(getRes.status).toBe(200);
    expect(getRes.body.data.username).toBe('testuser');

    const updateRes = await request(app).put(`/users/${userId}`).send({
      fullName: 'Test User'
    });
    expect(updateRes.status).toBe(200);
    expect(updateRes.body.data.fullName).toBe('Test User');

    const deleteRes = await request(app).delete(`/users/${userId}`);
    expect(deleteRes.status).toBe(200);

    const getAfterDeleteRes = await request(app).get(`/users/${userId}`);
    expect(getAfterDeleteRes.status).toBe(404);

    const listAfterDeleteRes = await request(app).get('/users');
    expect(listAfterDeleteRes.status).toBe(200);
    expect(listAfterDeleteRes.body.data.length).toBe(0);
  });

  test('POST /enable and POST /disable update status with matching email+username', async () => {
    await User.create({
      username: 'statususer',
      password: 'pass',
      email: 'status@example.com',
      status: false
    });

    const enableRes = await request(app).post('/enable').send({
      username: 'statususer',
      email: 'status@example.com'
    });
    expect(enableRes.status).toBe(200);
    expect(enableRes.body.data.status).toBe(true);

    const disableRes = await request(app).post('/disable').send({
      username: 'statususer',
      email: 'status@example.com'
    });
    expect(disableRes.status).toBe(200);
    expect(disableRes.body.data.status).toBe(false);
  });
});
