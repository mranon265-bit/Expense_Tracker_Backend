const { test, beforeEach, after } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const app = require('../src/app');
const pool = require('../src/config/db');

// Helper: registers a user, logs in, and returns their JWT token
async function registerAndLogin(email = 'alice@example.com') {
  await request(app)
    .post('/api/auth/register')
    .send({ name: 'Test User', email, password: 'password123' });

  const loginRes = await request(app)
    .post('/api/auth/login')
    .send({ email, password: 'password123' });

  return loginRes.body.token;
}

beforeEach(async () => {
  await pool.query('TRUNCATE TABLE expenses, incomes, users RESTART IDENTITY CASCADE');
});

after(async () => {
  await pool.end();
});

test('POST /api/expenses rejects requests without a JWT token', async () => {
  const res = await request(app)
    .post('/api/expenses')
    .send({ amount: 500, category_id: 1, note: 'Lunch' });

  assert.strictEqual(res.status, 401);
});

test('POST and GET /api/expenses create and return the user expenses', async () => {
  const token = await registerAndLogin('alice@example.com');

  const createRes = await request(app)
    .post('/api/expenses')
    .set('Authorization', `Bearer ${token}`)
    .send({ amount: 500, category_id: 1, note: 'Lunch' });

  assert.strictEqual(createRes.status, 201);

  const listRes = await request(app)
    .get('/api/expenses')
    .set('Authorization', `Bearer ${token}`);

  assert.strictEqual(listRes.status, 200);
  assert.strictEqual(listRes.body.expenses.length, 1);
  assert.strictEqual(listRes.body.expenses[0].amount, 500);
});

test('User B cannot see User A expenses', async () => {
  const aliceToken = await registerAndLogin('alice@example.com');
  const bobToken = await registerAndLogin('bob@example.com');

  await request(app)
    .post('/api/expenses')
    .set('Authorization', `Bearer ${aliceToken}`)
    .send({ amount: 1200, category_id: 1, note: 'Alice dinner' });

  const bobListRes = await request(app)
    .get('/api/expenses')
    .set('Authorization', `Bearer ${bobToken}`);

  assert.strictEqual(bobListRes.status, 200);
  assert.strictEqual(bobListRes.body.expenses.length, 0);
});

test('GET /api/summary calculates total_income, total_expense, and balance', async () => {
  const token = await registerAndLogin('alice@example.com');

  const incomeRes = await request(app)
    .post('/api/incomes')
    .set('Authorization', `Bearer ${token}`)
    .send({ amount: 5000, note: 'Salary' });

  assert.strictEqual(incomeRes.status, 201, JSON.stringify(incomeRes.body));

  const expenseRes = await request(app)
    .post('/api/expenses')
    .set('Authorization', `Bearer ${token}`)
    .send({ amount: 1500, category_id: 1, note: 'Groceries' });

  assert.strictEqual(expenseRes.status, 201, JSON.stringify(expenseRes.body));

  const summaryRes = await request(app)
    .get('/api/summary')
    .set('Authorization', `Bearer ${token}`);

  assert.strictEqual(summaryRes.status, 200);
  assert.strictEqual(summaryRes.body.total_income, 5000);
  assert.strictEqual(summaryRes.body.total_expense, 1500);
  assert.strictEqual(summaryRes.body.balance, 3500);
});