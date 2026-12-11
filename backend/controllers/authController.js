const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const ApiResponse = require('../utils/ApiResponse');

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

/**
 * Shared cookie options so login/register and logout stay consistent.
 */
const getCookieOptions = () => {
  const isProd = process.env.NODE_ENV === 'production';
  return {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? 'none' : 'lax',
    maxAge: SEVEN_DAYS_MS,
    path: '/',
  };
};

/**
 * Sign a JWT carrying the user's ID and role.
 */
const signToken = (user) => {
  if (!process.env.JWT_SECRET) {
    throw new ApiError(500, 'Server JWT configuration is missing.');
  }

  return jwt.sign(
    { id: user._id.toString(), role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
};

/**
 * Format safe user payload for responses.
 */
const formatUserPayload = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  isActive: user.isActive,
  createdAt: user.createdAt,
});

/**
 * @desc    Register a new Candidate or Recruiter
 * @route   POST /api/auth/register
 * @access  Public
 */
const register = async (req, res, next) => {
  try {
    const { name, email, password, role } = req.body;
    const normalizedEmail = email.trim().toLowerCase();
    const requestedRole = role || 'candidate';

    // Admin accounts cannot be created via public registration
    if (!['candidate', 'recruiter'].includes(requestedRole)) {
      throw new ApiError(
        403,
        'Public registration is only permitted for Candidate or Recruiter accounts.'
      );
    }

    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      throw new ApiError(409, 'An account with this email address already exists.');
    }

    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password,
      role: requestedRole,
    });

    const token = signToken(user);
    res.cookie('token', token, getCookieOptions());

    res.status(201).json(
      new ApiResponse(
        201,
        { user: formatUserPayload(user) },
        'Account registered successfully'
      )
    );
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Authenticate user and set HTTP-only JWT cookie
 * @route   POST /api/auth/login
 * @access  Public
 */
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const normalizedEmail = email.trim().toLowerCase();

    const user = await User.findOne({ email: normalizedEmail }).select('+password');
    if (!user) {
      throw new ApiError(401, 'Invalid email or password.');
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      throw new ApiError(401, 'Invalid email or password.');
    }

    if (!user.isActive) {
      throw new ApiError(403, 'Your account has been deactivated. Please contact an administrator.');
    }

    const token = signToken(user);
    res.cookie('token', token, getCookieOptions());

    res.status(200).json(
      new ApiResponse(
        200,
        { user: formatUserPayload(user) },
        'Logged in successfully'
      )
    );
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Logout user and clear authentication cookie
 * @route   POST /api/auth/logout
 * @access  Public
 */
const logout = async (req, res, next) => {
  try {
    const { maxAge, ...clearOptions } = getCookieOptions();
    res.clearCookie('token', clearOptions);

    res.status(200).json(new ApiResponse(200, null, 'Logged out successfully'));
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get currently authenticated user
 * @route   GET /api/auth/me
 * @access  Private
 */
const getMe = async (req, res, next) => {
  try {
    res.status(200).json(
      new ApiResponse(
        200,
        { user: formatUserPayload(req.user) },
        'Authenticated user fetched successfully'
      )
    );
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Provision an Administrator account using the server ADMIN_SETUP_SECRET
 * @route   POST /api/auth/admin-setup
 * @access  Public (Secret-protected)
 */
const setupAdmin = async (req, res, next) => {
  try {
    const expectedSecret = process.env.ADMIN_SETUP_SECRET || '';
    if (!expectedSecret) {
      throw new ApiError(503, 'Admin setup secret is not configured on the server.');
    }

    const { name, email, password, setupSecret } = req.body;
    const providedBuf = Buffer.from(String(setupSecret || ''), 'utf8');
    const expectedBuf = Buffer.from(expectedSecret, 'utf8');

    const secretMatches =
      providedBuf.length === expectedBuf.length &&
      crypto.timingSafeEqual(providedBuf, expectedBuf);

    if (!secretMatches) {
      throw new ApiError(403, 'Invalid admin setup secret.');
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      throw new ApiError(409, 'An account with this email address already exists.');
    }

    const admin = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password,
      role: 'admin',
      isActive: true,
    });

    const token = signToken(admin);
    res.cookie('token', token, getCookieOptions());

    res.status(201).json(
      new ApiResponse(
        201,
        { user: formatUserPayload(admin) },
        'Administrator account created successfully'
      )
    );
  } catch (error) {
    next(error);
  }
};

module.exports = {
  register,
  login,
  logout,
  getMe,
  setupAdmin,
};
