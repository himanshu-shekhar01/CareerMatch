const { validationResult } = require('express-validator');
const ApiError = require('../utils/ApiError');

/**
 * Express-validator middleware that checks validation errors
 * and forwards a formatted 400 ApiError to the centralized error handler.
 */
const validateRequest = (req, res, next) => {
  const result = validationResult(req);

  if (!result.isEmpty()) {
    const formattedErrors = result.array().map((err) => ({
      field: err.path,
      message: err.msg,
    }));

    return next(
      new ApiError(400, formattedErrors[0]?.message || 'Validation failed', formattedErrors)
    );
  }

  next();
};

module.exports = { validateRequest };
