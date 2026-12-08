const mysql = require('mysql2/promise');

function getDbConfig(includeDatabase = true) {
  const config = {
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    waitForConnections: true,
    connectionLimit: Number(process.env.DB_CONNECTION_LIMIT) || 10,
    queueLimit: 0,
    dateStrings: ['DATE'],
  };

  if (includeDatabase) {
    config.database = process.env.DB_NAME || 'student_management_db';
  }

  return config;
}

const pool = mysql.createPool(getDbConfig(true));

/**
 * Verifies MySQL database connectivity by acquiring a connection and running a lightweight ping query.
 */
async function verifyConnection() {
  const connection = await pool.getConnection();
  try {
    await connection.query('SELECT 1 AS connected');
    return { connected: true, database: process.env.DB_NAME || 'student_management_db' };
  } finally {
    connection.release();
  }
}

module.exports = {
  pool,
  getDbConfig,
  verifyConnection,
};
