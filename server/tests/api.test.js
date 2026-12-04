const assert = require('assert');
const http = require('http');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const { createApp } = require('../server');
const User = require('../models/User');
const Client = require('../models/Client');

const request = async (baseUrl, path, { method = 'GET', token = null, body = null } = {}) => {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  return { status: res.status, data };
};

const runTests = async () => {
  const mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());

  const app = createApp();
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}/api`;

  try {
    console.log('Running CRMP API Integration Tests...');

    // 1. Health Check
    const health = await request(baseUrl, '/health');
    assert.strictEqual(health.status, 200);
    assert.strictEqual(health.data.success, true);

    // 2. Seed users & clients
    await User.create({ name: 'Admin User', email: 'admin@test.com', password: 'Password@123', role: 'admin' });
    const manager = await User.create({ name: 'PM User', email: 'pm@test.com', password: 'Password@123', role: 'manager' });
    const employee = await User.create({ name: 'Dev User', email: 'dev@test.com', password: 'Password@123', role: 'employee' });

    const clientA = await Client.create({ companyName: 'Client A', contactPerson: 'Alice', email: 'clienta@test.com', assignedManager: manager._id });
    const clientB = await Client.create({ companyName: 'Client B', contactPerson: 'Bob', email: 'clientb@test.com', assignedManager: manager._id });

    const clientUserA = await User.create({
      name: 'Alice',
      email: 'clienta@test.com',
      password: 'Password@123',
      role: 'client',
      clientProfile: clientA._id,
    });

    // 3. Login tests
    const adminLogin = await request(baseUrl, '/auth/login', {
      method: 'POST',
      body: { email: 'admin@test.com', password: 'Password@123' },
    });
    assert.strictEqual(adminLogin.status, 200);
    const adminToken = adminLogin.data.data.token;

    const clientLogin = await request(baseUrl, '/auth/login', {
      method: 'POST',
      body: { email: 'clienta@test.com', password: 'Password@123' },
    });
    assert.strictEqual(clientLogin.status, 200);
    const clientToken = clientLogin.data.data.token;

    const empLogin = await request(baseUrl, '/auth/login', {
      method: 'POST',
      body: { email: 'dev@test.com', password: 'Password@123' },
    });
    const empToken = empLogin.data.data.token;

    // 4. Role enforcement: Employee cannot create project
    const forbiddenProj = await request(baseUrl, '/projects', {
      method: 'POST',
      token: empToken,
      body: { name: 'Forbidden', client: clientA._id, startDate: new Date(), expectedCompletionDate: new Date() },
    });
    assert.strictEqual(forbiddenProj.status, 403);

    // 5. Admin creates Project A (for Client A) and Project B (for Client B)
    const projARes = await request(baseUrl, '/projects', {
      method: 'POST',
      token: adminToken,
      body: {
        name: 'Alpha Portal',
        client: clientA._id,
        manager: manager._id,
        teamMembers: [employee._id],
        startDate: new Date().toISOString(),
        expectedCompletionDate: new Date(Date.now() + 86400000 * 30).toISOString(),
      },
    });
    assert.strictEqual(projARes.status, 201);
    const projAId = projARes.data.data._id;

    const projBRes = await request(baseUrl, '/projects', {
      method: 'POST',
      token: adminToken,
      body: {
        name: 'Beta Portal',
        client: clientB._id,
        manager: manager._id,
        startDate: new Date().toISOString(),
        expectedCompletionDate: new Date(Date.now() + 86400000 * 30).toISOString(),
      },
    });
    assert.strictEqual(projBRes.status, 201);
    const projBId = projBRes.data.data._id;

    // 6. Ownership isolation: Client A cannot view Client B's project
    const crossAccess = await request(baseUrl, `/projects/${projBId}`, { token: clientToken });
    assert.strictEqual(crossAccess.status, 403);

    // 7. Requirement submission & approval workflow
    const reqCreate = await request(baseUrl, '/requirements', {
      method: 'POST',
      token: clientToken,
      body: {
        title: 'SSO Integration',
        description: 'Need SAML SSO support',
        project: projAId,
        priority: 'High',
      },
    });
    assert.strictEqual(reqCreate.status, 201);
    const reqId = reqCreate.data.data._id;

    const reqApprove = await request(baseUrl, `/requirements/${reqId}/status`, {
      method: 'PATCH',
      token: adminToken,
      body: { status: 'Approved', comment: 'Approved for Sprint 1' },
    });
    assert.strictEqual(reqApprove.status, 200);
    assert.strictEqual(reqApprove.data.data.status, 'Approved');
    assert.strictEqual(reqApprove.data.data.approvalHistory.length, 2);

    // 8. Task creation & completion recalculates project progress
    const taskCreate = await request(baseUrl, '/tasks', {
      method: 'POST',
      token: adminToken,
      body: {
        title: 'Build SAML Endpoint',
        project: projAId,
        assignedTo: employee._id,
        priority: 'High',
      },
    });
    assert.strictEqual(taskCreate.status, 201);
    const taskId = taskCreate.data.data._id;

    const taskComplete = await request(baseUrl, `/tasks/${taskId}`, {
      method: 'PUT',
      token: empToken,
      body: { status: 'Completed' },
    });
    assert.strictEqual(taskComplete.status, 200);

    const projCheck = await request(baseUrl, `/projects/${projAId}`, { token: adminToken });
    assert.strictEqual(projCheck.data.data.project.completionPercentage, 100);

    // 9. Dashboard stats
    const dash = await request(baseUrl, '/reports/dashboard', { token: adminToken });
    assert.strictEqual(dash.status, 200);
    assert.strictEqual(dash.data.data.kpis.totalClients, 2);

    console.log('ALL API INTEGRATION TESTS PASSED!');
  } finally {
    server.close();
    await mongoose.connection.close();
    await mongod.stop();
  }
};

runTests().catch((err) => {
  console.error('Test failed:', err);
  process.exit(1);
});
