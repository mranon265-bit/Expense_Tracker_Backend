# Overview : Expense Tracker Backend
This project is implementation of a expense tracker . Users can register a new account, log into their accounts, and track their expenses and incomes.
JWT is used for authorisation, and SQL with parameterised query is used for the database. 
## Tech Stack
- Backend Framework: `Express.js` is used to implement the web server. 
- Database: `postgres` database is used to store and retrieve user data. 
- No ORM: No ORM was used . Raw SQL is used to query the database from the web server.

## Project Structure

```text
Expense_Tracker_Backend/
├── sql/                     # Database schema and initial category seed scripts
├── src/
│   ├── config/
│   │   └── db.js            # PostgreSQL connection pool setup
│   ├── middleware/
│   │   └── auth.js          # JWT verification middleware
│   ├── routes/
│   │   ├── auth.js          # User registration, login, and profile endpoints
│   │   ├── categories.js    # Expense category retrieval endpoint
│   │   ├── expenses.js      # Expense CRUD and filtering endpoints
│   │   ├── incomes.js       # Income CRUD and filtering endpoints
│   │   └── summary.js       # Financial totals and category breakdown endpoint
│   └── server.js            # Express app setup, middleware, and route mounting
├── tests/                   # HTTP API test files (test.http)
├── .env                     # Local environment variables (ignored by Git)
├── .gitignore               # Files and folders excluded from version control
├── package.json             # Project dependencies and npm scripts
└── README.md                # Project documentation

```

## How to set up locally 
### Local Setup Instructions (Step-by-Step)
Exact commands to run the project from scratch:

- Clone the repo & run npm install.
```bash
git clone https://github.com/mranon265-bit/Expense_Tracker_Backend.git
npm install
```
- Create a .env file with entries for PORT, JWT_SECRET and DATABASE_URL

- Create the PostgreSQL database (expense_tracker) and run the CREATE TABLE + INSERT INTO categories SQL commands (or link to a schema.sql file in your repo). Commands can be found in `sql/schema.sql`

- Start the server (npm run dev or node src/server.js).

## Database Schema

The database (`expense_tracker`) consists of four relational tables:

* **`users`**: Stores registered accounts (`id`, `name`, `email` with a `UNIQUE` constraint, `password` as a bcrypt hash, `created_at`).
* **`categories`**: Global lookup table seeded with 8 default expense categories (`id` 1–8, `name`).
* **`expenses`**: Stores user expense records (`id`, `user_id` referencing `users(id)` with `ON DELETE CASCADE`, `category_id` referencing `categories(id)` with `ON DELETE RESTRICT`, `amount` as an integer, `date`, `note`, `created_at`). Indexed on `(user_id, date)` for fast date-range queries.
* **`incomes`**: Stores user income records (`id`, `user_id` referencing `users(id)` with `ON DELETE CASCADE`, `amount` as a positive integer, `date`, `note`, `created_at`). Indexed on `(user_id, date)`.

### Key Design Decisions
* **Integer Monetary Storage**: Amounts are stored as integers (e.g., cents/paisa or whole currency units) rather than floating-point numbers to prevent binary rounding inaccuracies during aggregation.
* **Strict Data Ownership**: Every read, update, and delete query filters by `req.userId` extracted from the verified JWT, ensuring users can only access or modify their own records.
* **Parameterized Queries**: All SQL statements use `$1, $2, ...` placeholders via `pg` to prevent SQL injection.

---

## API Endpoints

All endpoints under `/api/categories`, `/api/expenses`, `/api/incomes`, and `/api/summary` require a valid JWT in the request header:
`Authorization: Bearer <token>`

### Authentication
| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | No | Register a new user (`name`, `email`, `password`) |
| `POST` | `/api/auth/login` | No | Authenticate user and return a JWT (`email`, `password`) |
| `GET` | `/api/auth/me` | Yes | Return the currently authenticated user's profile |

### Categories
| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/categories` | Yes | Retrieve all available expense categories |

### Expenses
| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/expenses` | Yes | Create a new expense (`amount`, `category_id`, `date`, `note`) |
| `GET` | `/api/expenses` | Yes | List user expenses (supports `?category_id=`, `?start_date=`, `?end_date=`) |
| `PATCH` | `/api/expenses/:id` | Yes | Partially update an existing expense by ID |
| `DELETE` | `/api/expenses/:id` | Yes | Delete an expense by ID |

### Incomes
| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/incomes` | Yes | Create a new income entry (`amount`, `date`, `note`) |
| `GET` | `/api/incomes` | Yes | List user incomes (supports `?start_date=`, `?end_date=`) |
| `PATCH` | `/api/incomes/:id` | Yes | Partially update an existing income entry by ID |
| `DELETE` | `/api/incomes/:id` | Yes | Delete an income entry by ID |

### Financial Summary
| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/summary` | Yes | Get `total_income`, `total_expense`, `balance`, and `expenses_by_category` (supports `?start_date=`, `?end_date=`) |

