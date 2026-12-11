const mongoose = require('mongoose');
const User = require('../models/User');
const ApiResponse = require('../utils/ApiResponse');

/**
 * Safely count documents for collections that may be registered in later phases.
 */
const safeModelCount = async (modelName, filter = {}) => {
  if (!mongoose.models[modelName]) {
    return 0;
  }
  return mongoose.models[modelName].countDocuments(filter);
};

/**
 * @desc    Fetch live platform counts from MongoDB for the landing page
 * @route   GET /api/stats/public
 * @access  Public
 */
const getPublicStats = async (req, res, next) => {
  try {
    const [candidates, recruiters, activeJobs, applications] = await Promise.all([
      User.countDocuments({ role: 'candidate', isActive: true }),
      User.countDocuments({ role: 'recruiter', isActive: true }),
      safeModelCount('Job', { status: 'Active' }),
      safeModelCount('Application'),
    ]);

    res.status(200).json(
      new ApiResponse(
        200,
        {
          candidates,
          recruiters,
          activeJobs,
          applications,
        },
        'Public platform statistics fetched successfully'
      )
    );
  } catch (error) {
    next(error);
  }
};

module.exports = { getPublicStats };
