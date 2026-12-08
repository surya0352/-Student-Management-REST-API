class AppError extends Error {
  constructor(message, statusCode = 500, details = null) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.details = details;
  }
}

function notFoundHandler(req, res) {
  res.status(404).json({
    success: false,
    message: `Route ${req.method} ${req.originalUrl} not found.`,
  });
}

function errorHandler(err, _req, res, _next) {
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({
      success: false,
      message: 'Malformed JSON in request body.',
    });
  }

  if (err instanceof AppError) {
    const body = { success: false, message: err.message };
    if (err.details) body.errors = err.details;
    return res.status(err.statusCode).json(body);
  }

  if (err && err.code === 'ER_DUP_ENTRY') {
    const sqlMessage = err.sqlMessage || '';
    let message = 'A student with the provided unique identifier already exists.';
    if (sqlMessage.includes('email')) {
      message = 'A student with this email already exists.';
    } else if (sqlMessage.includes('student_code')) {
      message = 'A student with this student_code already exists.';
    }
    return res.status(409).json({
      success: false,
      message,
    });
  }

  if (
    err &&
    ['ECONNREFUSED', 'PROTOCOL_CONNECTION_LOST', 'ER_ACCESS_DENIED_ERROR', 'ER_BAD_DB_ERROR'].includes(
      err.code
    )
  ) {
    return res.status(503).json({
      success: false,
      message: 'Database connection unavailable. Please verify MySQL server and .env configuration.',
    });
  }

  if (process.env.NODE_ENV !== 'test') {
    console.error('Unhandled error:', err);
  }

  return res.status(500).json({
    success: false,
    message: 'Internal server error.',
  });
}

module.exports = {
  AppError,
  notFoundHandler,
  errorHandler,
};
