/**
 * Custom Error class for consistent API error handling.
 * Controllers and services throw ApiError instances so the centralized
 * error middleware can format HTTP status codes and payloads uniformly.
 */
class ApiError extends Error {
  constructor(statusCode, message = 'Something went wrong', errors = []) {
    super(message);
    this.name = 'ApiError';
    this.statusCode = statusCode;
    this.errors = errors;
    this.isOperational = true;

    Error.captureStackTrace(this, this.constructor);
  }
}

module.exports = ApiError;
