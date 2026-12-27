const { test, beforeEach, after } = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");
const app = require("../src/app");
const pool = require("../src/config/db");

// Wipe test user rows before each test so every run starts clean
beforeEach(async () => {
  await pool.query(
    "TRUNCATE TABLE expenses, incomes, users RESTART IDENTITY CASCADE",
  );
});

// Close PostgreSQL connections at the end so the terminal prompt exits cleanly
after(async () => {
  await pool.end();
});

test("POST /api/auth/register creates a new user", async () => {
  const res = await request(app).post("/api/auth/register").send({
    name: "Test User",
    email: "test@example.com",
    password: "password123",
  });

  assert.strictEqual(res.status, 201);

  assert.strictEqual(res.body.email, "test@example.com");
  assert.strictEqual(res.body.password, undefined);
});

test("POST /api/auth/login returns a JWT token", async () => {
  // 1. Arrange: create the user first
  await request(app).post("/api/auth/register").send({
    name: "Test User",
    email: "test@example.com",
    password: "password123",
  });

  // 2. Act: log in with the same credentials
  const res = await request(app).post("/api/auth/login").send({
    email: "test@example.com",
    password: "password123",
  });

  // 3. Assert: verify 200 status and that a token string came back
  assert.strictEqual(res.status, 200);
  assert.ok(res.body.token);
});
