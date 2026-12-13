/**
 * Handles unmatched routes with a standardized 404 JSON response.
 */
const notFound = (req, res, next) => {
  const error = new Error(`Route not found: ${req.originalUrl}`);
  error.statusCode = 404;
  next(error);
};

/**
 * Centralized error handler.
 * Maps Mongoose and JWT errors into safe user-facing responses without exposing stack traces.
 */
// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  let statusCode = err.statusCode || err.status || 500;
  let message = err.message || 'An unexpected server error occurred.';
  let errors = null;

  // Malformed JSON request body from express.json()
  if (err.type === 'entity.parse.failed') {
    statusCode = 400;
    message = 'Invalid JSON format in request body.';
  }

  // Mongoose invalid ObjectId
  if (err.name === 'CastError') {
    statusCode = 400;
    message = `Invalid identifier format for ${err.path}.`;
  }

  // Mongoose schema validation error
  if (err.name === 'ValidationError') {
    statusCode = 400;
    message = 'Validation failed. Please check your input fields.';
    errors = Object.values(err.errors).map((item) => ({
      field: item.path,
      message: item.message,
    }));
  }

  // MongoDB duplicate key error (e.g., duplicate email)
  if (err.code === 11000) {
    statusCode = 409;
    const duplicateField = Object.keys(err.keyPattern || {})[0] || 'field';
    message =
      duplicateField === 'email'
        ? 'An account with this email already exists.'
        : `Duplicate value for ${duplicateField}.`;
  }

  // Payload too large
  if (err.type === 'entity.too.large') {
    statusCode = 413;
    message = 'Request payload exceeds maximum allowed size.';
  }

  // CORS origin rejection
  if (err.message === 'CORS_ORIGIN_NOT_ALLOWED') {
    statusCode = 403;
    message = 'Origin not allowed by CORS policy.';
  }

  // Never send internal stack traces or raw 500 messages in production
  if (statusCode === 500 && process.env.NODE_ENV === 'production') {
    message = 'Internal server error. Please try again later.';
  }

  const payload = {
    success: false,
    message,
  };

  if (errors) {
    payload.errors = errors;
  }

  res.status(statusCode).json(payload);
};

module.exports = { notFound, errorHandler };
