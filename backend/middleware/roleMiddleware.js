const ApiError = require('../utils/ApiError');

/**
 * Role-based authorization middleware factory.
 * Usage: router.get('/admin-only', protect, authorizeRoles('admin'), handler)
 */
const authorizeRoles = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return next(new ApiError(401, 'Authentication required.'));
    }

    if (!allowedRoles.includes(req.user.role)) {
      return next(
        new ApiError(403, `Access denied. Required role: ${allowedRoles.join(' or ')}.`)
      );
    }

    next();
  };
};

module.exports = { authorizeRoles };
