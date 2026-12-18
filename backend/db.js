const { Pool } = require('pg');

const connectionString = process.env.DATABASE_URL;

const shouldUseSsl =
  process.env.NODE_ENV === 'production' ||
  Boolean(connectionString && /sslmode=require|neon\.tech/i.test(connectionString));

const pool = new Pool({
  connectionString,
  ssl: shouldUseSsl ? { rejectUnauthorized: false } : false,
  max: 10,
  idleTimeoutMillis: 30000,
});

pool.on('error', (err) => {
  console.error('Unexpected PostgreSQL pool error:', err.message);
});

const query = (text, params) => pool.query(text, params);

module.exports = { pool, query };
