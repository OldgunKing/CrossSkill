class AppError extends Error {
  constructor(message, statusCode = 500, code = 'APP_ERROR') {
    super(message);
    this.name = this.constructor.name;
    this.statusCode = statusCode;
    this.code = code;
  }
}

class ValidationError extends AppError {
  constructor(message) {
    super(message, 400, 'VALIDATION_ERROR');
  }
}

class NotFoundError extends AppError {
  constructor(message) {
    super(message, 404, 'NOT_FOUND');
  }
}

class FilesystemError extends AppError {
  constructor(message) {
    super(message, 500, 'FILESYSTEM_ERROR');
  }
}

function sendError(res, error) {
  const statusCode = error.statusCode || 500;
  res.status(statusCode).json({
    success: false,
    error: error.message || 'Unexpected server error',
    code: error.code || 'INTERNAL_ERROR'
  });
}

module.exports = {
  AppError,
  ValidationError,
  NotFoundError,
  FilesystemError,
  sendError
};
