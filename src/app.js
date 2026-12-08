const express = require('express');
const cors = require('cors');
const { verifyConnection: defaultVerifyConnection } = require('./config/db');
const { studentModel: defaultStudentModel } = require('./models/studentModel');
const { createStudentRouter } = require('./routes/studentRoutes');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');

function createApp({
  studentModel = defaultStudentModel,
  verifyConnection = defaultVerifyConnection,
} = {}) {
  const app = express();

  app.use(cors());
  app.use(express.json());

  app.get('/', (_req, res) => {
    res.status(200).json({
      success: true,
      message: 'Student Management REST API',
      endpoints: {
        health: 'GET /api/health',
        registerStudent: 'POST /api/students',
        getAllStudents: 'GET /api/students',
        getStudentById: 'GET /api/students/:id',
        updateStudent: 'PUT /api/students/:id',
        patchStudent: 'PATCH /api/students/:id',
        deleteStudent: 'DELETE /api/students/:id',
      },
    });
  });

  app.get('/api/health', async (_req, res) => {
    try {
      const dbStatus = await verifyConnection();
      return res.status(200).json({
        success: true,
        status: 'ok',
        database: 'connected',
        details: dbStatus,
        timestamp: new Date().toISOString(),
      });
    } catch (err) {
      return res.status(503).json({
        success: false,
        status: 'degraded',
        database: 'disconnected',
        message: err.message,
        timestamp: new Date().toISOString(),
      });
    }
  });

  app.use('/api/students', createStudentRouter(studentModel));

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

module.exports = {
  createApp,
};
