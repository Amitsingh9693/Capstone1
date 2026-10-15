const { v4: uuidv4 } = require('uuid');

const errorHandler = (err, req, res, next) => {
  const requestId = req.headers['x-request-id'] || uuidv4();
  console.error(`[Error] [RequestID: ${requestId}]`, err);

  const statusCode = err.statusCode || (err.name === 'ValidationError' ? 400 : 500);
  const code = err.code || (err.name === 'ValidationError' ? 'VALIDATION_ERROR' : 'INTERNAL_SERVER_ERROR');
  const message = err.message || 'An unexpected internal error occurred.';

  res.status(statusCode).json({
    error: {
      code,
      message,
      requestId,
      details: err.details || (err.errors ? Object.keys(err.errors).map(key => err.errors[key].message) : undefined)
    }
  });
};

module.exports = errorHandler;
