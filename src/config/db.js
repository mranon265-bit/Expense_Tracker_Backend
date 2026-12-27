const { Pool, types } = require('pg');

// 1082 = Postgres DATE type. Return it as a plain string "2026-12-03".
types.setTypeParser(1082, (val) => val);

const isTest = process.env.NODE_ENV === 'test';

const pool = new Pool({
  connectionString: isTest
    ? process.env.TEST_DATABASE_URL
    : process.env.DATABASE_URL,
});

module.exports = pool;