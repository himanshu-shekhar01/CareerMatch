const jwt = require('jsonwebtoken');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');

/**
 * Protect routes by verifying the JWT stored in the HTTP-only 'token' cookie.
 * Attaches the authenticated User document to req.user.
 */
const protect = async (req, res, next) => {
  try {
    const token = req.cookies?.token;

    if (!token) {
      return next(new ApiError(401, 'Authentication required. Please log in.'));
    }

    if (!process.env.JWT_SECRET) {
      return next(new ApiError(500, 'Server JWT configuration is missing.'));
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id);

    if (!user) {
      return next(new ApiError(401, 'Account associated with this token no longer exists.'));
    }

    if (!user.isActive) {
      return next(new ApiError(403, 'Your account has been deactivated. Please contact support.'));
    }

    req.user = user;
    next();
  } catch (error) {
    next(error);
  }
};

module.exports = { protect };

/**
 * Optional authentication middleware for public routes that enhance responses
 * when a user is signed in (e.g., showing saved-job status or match scores).
 * Silently proceeds as unauthenticated if no valid token is present.
 */
const optionalProtect = async (req, _res, next) => {
  try {
    const token = req.cookies?.token;
    if (!token || !process.env.JWT_SECRET) {
      return next();
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id);
    if (user && user.isActive) {
      req.user = user;
    }
  } catch {
    // Ignore invalid/expired token on optional-auth routes
  }
  next();
};

module.exports = { protect, optionalProtect };
