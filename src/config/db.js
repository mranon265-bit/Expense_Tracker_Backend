const pg= require('pg')
const { Pool, types } = require('pg');
// 1082 = Postgres DATE type. Return it as a plain string "2026-12-03".
types.setTypeParser(1082, (val) => val);
const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
});

module.exports = pool;