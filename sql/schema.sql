CREATE TABLE
    users (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        email VARCHAR(255) UNIQUE NOT NULL,
        password TEXT NOT NULL,
        created_at TIMESTAMPTZ DEFAULT NOW ()
    );

CREATE TABLE
    categories (
        id SERIAL PRIMARY KEY,
        name VARCHAR(50) UNIQUE NOT NULL
    );

CREATE TABLE
    incomes (
        id SERIAL PRIMARY KEY,
        user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        amount INTEGER NOT NULL CHECK (amount>0), 
        date DATE NOT NULL,
        note TEXT,
        created_at TIMESTAMPTZ DEFAULT NOW()
    );

CREATE TABLE 
    expenses (
        id SERIAL PRIMARY KEY,
        user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        category_id INTEGER NOT NULL REFERENCES categories(id) ON DELETE RESTRICT,
        amount INTEGER NOT NULL CHECK (amount>0), 
        date DATE NOT NULL,
        note TEXT,
        created_at TIMESTAMPTZ DEFAULT NOW()
    );

CREATE INDEX idx_incomes_user_date ON incomes(user_id,date);
CREATE INDEX idx_expenses_user_date ON expenses(user_id,date);
CREATE INDEX idx_expenses_user_category ON expenses(user_id,category_id);


INSERT INTO categories (name) VALUES 
    ('Food'),
    ('Rent'),
    ('Transport'),
    ('Utilities'),
    ('Entertainment'),
    ('Healthcare'),
    ('Shopping'),
    ('Other')
ON CONFLICT (name) DO NOTHING;