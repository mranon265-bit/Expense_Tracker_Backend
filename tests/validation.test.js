const { test, beforeEach, after } = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");
const app = require("../src/app");
const pool = require("../src/config/db");

const user = { name: "Test", email: "test@example.com", password: "password123" };
let token;

// Sends a request as the logged-in user
function send(method, url, body) {
  const req = request(app)[method](url).set("Authorization", `Bearer ${token}`);
  return body === undefined ? req : req.send(body);
}

beforeEach(async () => {
  await pool.query("TRUNCATE TABLE expenses, incomes, users RESTART IDENTITY CASCADE");
  await request(app).post("/api/auth/register").send(user);
  const res = await request(app).post("/api/auth/login").send(user);
  token = res.body.token;

  // after the TRUNCATE, both of these get id 1
  await send("post", "/api/expenses", { amount: 100, category_id: 1, note: "hi", date: "2026-12-01" });
  await send("post", "/api/incomes", { amount: 100, note: "hi", date: "2026-12-01" });
});

after(async () => {
  await pool.end();
});

test("requests with no body return 400", async () => {
  const routes = [
    ["post", "/api/auth/register"],
    ["post", "/api/auth/login"],
    ["post", "/api/expenses"],
    ["patch", "/api/expenses/1"],
    ["post", "/api/incomes"],
    ["patch", "/api/incomes/1"],
  ];
  for (const [method, url] of routes) {
    const res = await send(method, url);
    assert.strictEqual(res.status, 400, `${method} ${url}`);
  }
});

test("register rejects bad input", async () => {
  const badFields = [
    { email: "@" },
    { name: "   " },
    { name: "n".repeat(300) },
    { password: "short" },
  ];
  for (const bad of badFields) {
    const res = await request(app)
      .post("/api/auth/register")
      .send({ ...user, email: "new@example.com", ...bad });
    assert.strictEqual(res.status, 400, JSON.stringify(bad));
  }
});

test("register cleans the email, and login ignores its case", async () => {
  const res = await request(app)
    .post("/api/auth/register")
    .send({ ...user, email: "  Bob@Example.com " });
  assert.strictEqual(res.status, 201);
  assert.strictEqual(res.body.email, "bob@example.com");

  const login = await request(app)
    .post("/api/auth/login")
    .send({ email: "BOB@example.com", password: user.password });
  assert.strictEqual(login.status, 200);
});

test("expenses and incomes reject bad fields", async () => {
  const badFields = [
    { amount: 0 },
    { amount: 1.5 },
    { amount: "100" },
    { amount: 3000000000 },
    { date: "12/03/2026" },
    { date: "2026-02-30" },
    { note: { a: 1 } },
  ];
  for (const url of ["/api/expenses", "/api/incomes"]) {
    for (const bad of badFields) {
      const label = `${url} ${JSON.stringify(bad)}`;
      const created = await send("post", url, { amount: 5, category_id: 1, ...bad });
      assert.strictEqual(created.status, 400, `post ${label}`);
      const updated = await send("patch", `${url}/1`, bad);
      assert.strictEqual(updated.status, 400, `patch ${label}`);
    }
  }
});

test("updating with a null date returns 400", async () => {
  for (const url of ["/api/expenses/1", "/api/incomes/1"]) {
    const res = await send("patch", url, { date: null });
    assert.strictEqual(res.status, 400, url);
  }
});

test("updating one field keeps the others", async () => {
  const { body } = await send("patch", "/api/expenses/1", { amount: 500 });
  assert.strictEqual(body.expense.amount, 500);
  assert.strictEqual(body.expense.category_id, 1);
  assert.strictEqual(body.expense.note, "hi");
  assert.strictEqual(body.expense.date, "2026-12-01");
});

test("a note can be cleared with null", async () => {
  const expense = await send("patch", "/api/expenses/1", { note: null });
  assert.strictEqual(expense.body.expense.note, null);
  const income = await send("patch", "/api/incomes/1", { note: null });
  assert.strictEqual(income.body.income.note, null);
});

test("deleting a huge id returns 400", async () => {
  for (const url of ["/api/expenses", "/api/incomes"]) {
    const res = await send("delete", `${url}/99999999999`);
    assert.strictEqual(res.status, 400, url);
  }
});

test("failed logins give the same answer for known and unknown emails", async () => {
  const unknown = await request(app)
    .post("/api/auth/login")
    .send({ email: "nobody@example.com", password: "password123" });
  const wrong = await request(app)
    .post("/api/auth/login")
    .send({ email: user.email, password: "wrongpassword" });
  assert.strictEqual(unknown.status, 401);
  assert.strictEqual(wrong.status, 401);
  assert.deepStrictEqual(unknown.body, wrong.body);
});
