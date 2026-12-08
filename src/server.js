require('dotenv').config();
const { createApp } = require('./app');
const { pool, verifyConnection } = require('./config/db');

const PORT = Number(process.env.PORT) || 5000;
const app = createApp();

async function startServer() {
  try {
    const dbStatus = await verifyConnection();
    console.log(`MySQL connected successfully (database: ${dbStatus.database}).`);
  } catch (err) {
    console.warn(
      `Warning: Initial MySQL connection check failed (${err.message}). Server will start, and /api/health will report disconnected until MySQL is available.`
    );
  }

  const server = app.listen(PORT, () => {
    console.log(`Student Management REST API listening on http://localhost:${PORT}`);
  });

  const shutdown = async (signal) => {
    console.log(`\nReceived ${signal}. Shutting down gracefully...`);
    server.close(async () => {
      await pool.end();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

startServer();
