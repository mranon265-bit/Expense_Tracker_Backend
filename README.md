# Expense Tracker REST API

A backend REST API for tracking personal expenses, incomes, and financial summaries, built with Node.js, Express, and PostgreSQL.

## Features

- **Authentication & Authorization:** User registration and login with bcrypt password hashing and stateless JWT authentication.
- **Expense & Income Management:** Full CRUD support for tracking expenses (categorized) and incomes with integer-based monetary storage to avoid floating-point rounding issues.
- **Financial Summaries:** Aggregated `total_income`, `total_expense`, and `balance` calculations per user.
- **Data Isolation:** Strict user-level authorization ensuring users can only access and modify their own records.
- **Structured Logging:** HTTP request logging with `morgan` and persistent JSON error logging via `pino` (`logs/app.log`) handled by a centralized error middleware.
- **Automated Integration Testing:** End-to-end API tests powered by Node's built-in test runner (`node:test`) and `supertest` against an isolated PostgreSQL test database.

## Tech Stack

- **Runtime:** Node.js (v20+)
- **Framework:** Express
- **Database:** PostgreSQL (`pg` connection pooling)
- **Authentication:** `jsonwebtoken` (JWT), `bcrypt`
- **Logging:** `pino`, `morgan`
- **Validation:** `zod`
- **Testing:** `node:test`, `node:assert/strict`, `supertest`

## Project Structure

```text
Expense_Tracker_Backend/
├── logs/                  # Pino error logs
├── sql/                   # Database schema and seed scripts
├── src/
│   ├── config/
│   │   ├── db.js          # PostgreSQL pool (switches between dev and test DB)
│   │   └── logger.js      # Pino logger configuration
│   ├── middleware/        # JWT auth and validation middleware
│   ├── routes/
│   │   ├── auth.js        # /api/auth (register, login)
│   │   ├── categories.js  # /api/categories
│   │   ├── expenses.js    # /api/expenses
│   │   ├── incomes.js     # /api/incomes
│   │   └── summary.js     # /api/summary
│   ├── schemas.js         # Zod schemas for request bodies
│   ├── app.js             # Express app setup, middleware, routes, error handler
│   └── server.js          # HTTP server startup
├── tests/
│   ├── auth.test.js       # Authentication integration tests
│   ├── expenses.test.js   # Expenses, user isolation, and summary integration tests
│   └── validation.test.js # Bad input and regression tests
├── .env
└── package.json

```

## Getting Started

### 1. Prerequisites

* Node.js v20+
* PostgreSQL

### 2. Installation

```bash
git clone https://github.com/mranon265-bit/Expense_Tracker_Backend.git
cd Expense_Tracker_Backend
npm install

```

### 3. Environment Variables

Create a `.env` file in the project root:

```env
PORT=3000
JWT_SECRET=your_jwt_secret_key
DATABASE_URL=postgresql://expense_user:your_password@localhost:5432/expense_tracker
TEST_DATABASE_URL=postgresql://expense_user:your_password@localhost:5432/expense_tracker_test

```

### 4. Database Setup

Create the development and test databases in PostgreSQL and load the schema:

```bash
sudo -u postgres createdb -O expense_user expense_tracker
sudo -u postgres createdb -O expense_user expense_tracker_test

psql -U expense_user -d expense_tracker -h localhost -f sql/schema.sql
psql -U expense_user -d expense_tracker_test -h localhost -f sql/schema.sql

```

### 5. Running the Server

```bash
# Development mode (with nodemon)
npm run dev

# Production mode
npm start

```

## Running Tests

Integration tests run against `expense_tracker_test` (`NODE_ENV=test`), leaving development data untouched:

```bash
npm test

```

## API Endpoints

### Auth

| Method | Endpoint | Description | Auth Required |
| --- | --- | --- | --- |
| `POST` | `/api/auth/register` | Register a new user | No |
| `POST` | `/api/auth/login` | Authenticate user and receive JWT | No |

### Categories

| Method | Endpoint | Description | Auth Required |
| --- | --- | --- | --- |
| `GET` | `/api/categories` | List available expense categories | Yes |

### Expenses

| Method | Endpoint | Description | Auth Required |
| --- | --- | --- | --- |
| `GET` | `/api/expenses` | Get all expenses for the logged-in user | Yes |
| `POST` | `/api/expenses` | Create a new expense | Yes |
| `PATCH` | `/api/expenses/:id` | Update an existing expense | Yes |
| `DELETE` | `/api/expenses/:id` | Delete an expense | Yes |

### Incomes

| Method | Endpoint | Description | Auth Required |
| --- | --- | --- | --- |
| `GET` | `/api/incomes` | Get all incomes for the logged-in user | Yes |
| `POST` | `/api/incomes` | Create a new income record | Yes |
| `PATCH` | `/api/incomes/:id` | Update an existing income record | Yes |
| `DELETE` | `/api/incomes/:id` | Delete an income record | Yes |

### Summary

| Method | Endpoint | Description | Auth Required |
| --- | --- | --- | --- |
| `GET` | `/api/summary` | Get `total_income`, `total_expense`, and `balance` | Yes |

```

