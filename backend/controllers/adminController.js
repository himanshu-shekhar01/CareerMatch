const User = require('../models/User');
const Job = require('../models/Job');
const JobMatch = require('../models/JobMatch');
const CandidateProfile = require('../models/CandidateProfile');
const Skill = require('../models/Skill');
const { Application, APPLICATION_STATUSES } = require('../models/Application');
const ApiError = require('../utils/ApiError');
const ApiResponse = require('../utils/ApiResponse');
const { ensureDefaultSkillsSeeded } = require('../services/skillExtractor');

const escapeRegex = (str = '') => String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * @desc    Get live platform-wide summary counts for Admin Dashboard
 * @route   GET /api/admin/dashboard
 * @access  Private (Admin)
 */
const getAdminDashboard = async (_req, res, next) => {
  try {
    await ensureDefaultSkillsSeeded();

    const [
      candidates,
      recruiters,
      admins,
      inactiveUsers,
      totalJobs,
      activeJobs,
      externalJobs,
      totalApplications,
      totalSkills,
    ] = await Promise.all([
      User.countDocuments({ role: 'candidate' }),
      User.countDocuments({ role: 'recruiter' }),
      User.countDocuments({ role: 'admin' }),
      User.countDocuments({ isActive: false }),
      Job.countDocuments(),
      Job.countDocuments({ status: 'Active' }),
      Job.countDocuments({ isExternal: true }),
      Application.countDocuments(),
      Skill.countDocuments(),
    ]);

    res.status(200).json(
      new ApiResponse(
        200,
        {
          totalUsers: candidates + recruiters + admins,
          candidates,
          recruiters,
          admins,
          inactiveUsers,
          totalJobs,
          activeJobs,
          externalJobs,
          totalApplications,
          totalSkills,
        },
        'Admin dashboard summary fetched successfully'
      )
    );
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    List users with optional role, active status, and keyword filters
 * @route   GET /api/admin/users
 * @access  Private (Admin)
 */
const listUsers = async (req, res, next) => {
  try {
    const { role = '', isActive = '', q = '' } = req.query;

    const filter = {};
    if (role && ['candidate', 'recruiter', 'admin'].includes(role)) {
      filter.role = role;
    }
    if (isActive === 'true') filter.isActive = true;
    if (isActive === 'false') filter.isActive = false;
    if (q && q.trim()) {
      const rx = new RegExp(escapeRegex(q.trim()), 'i');
      filter.$or = [{ name: rx }, { email: rx }];
    }

    const users = await User.find(filter)
      .select('name email role isActive createdAt updatedAt')
      .sort({ createdAt: -1 })
      .lean();

    res.status(200).json(
      new ApiResponse(200, { users, total: users.length }, 'Users fetched successfully')
    );
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Activate or deactivate a Candidate or Recruiter account
 * @route   PATCH /api/admin/users/:id/status
 * @access  Private (Admin)
 */
const toggleUserActiveStatus = async (req, res, next) => {
  try {
    const { isActive } = req.body;
    if (typeof isActive !== 'boolean') {
      throw new ApiError(400, 'Please provide a boolean isActive value.');
    }

    const target = await User.findById(req.params.id);
    if (!target) {
      throw new ApiError(404, 'User account not found.');
    }

    if (target._id.toString() === req.user._id.toString()) {
      throw new ApiError(400, 'You cannot deactivate your own administrator account.');
    }

    if (target.role === 'admin') {
      throw new ApiError(403, 'Administrator accounts cannot be deactivated here.');
    }

    target.isActive = isActive;
    await target.save();

    res.status(200).json(
      new ApiResponse(
        200,
        {
          user: {
            _id: target._id,
            name: target.name,
            email: target.email,
            role: target.role,
            isActive: target.isActive,
            createdAt: target.createdAt,
          },
        },
        isActive ? 'User account activated' : 'User account deactivated'
      )
    );
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    List all platform jobs for Admin moderation
 * @route   GET /api/admin/jobs
 * @access  Private (Admin)
 */
const listAllJobs = async (req, res, next) => {
  try {
    const { status = '', jobOrigin = 'all', q = '' } = req.query;

    const filter = {};
    if (status && ['Active', 'Closed'].includes(status)) {
      filter.status = status;
    }
    if (jobOrigin === 'internal') filter.isExternal = { $ne: true };
    if (jobOrigin === 'external') filter.isExternal = true;
    if (q && q.trim()) {
      const rx = new RegExp(escapeRegex(q.trim()), 'i');
      filter.$or = [{ title: rx }, { companyName: rx }, { location: rx }, { sourcePlatform: rx }];
    }

    const jobs = await Job.find(filter)
      .populate('recruiterId', 'name email')
      .sort({ createdAt: -1 })
      .lean();

    res.status(200).json(
      new ApiResponse(200, { jobs, total: jobs.length }, 'Jobs fetched for moderation')
    );
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Toggle job status (Active / Closed) as Admin
 * @route   PATCH /api/admin/jobs/:id/status
 * @access  Private (Admin)
 */
const updateJobStatusAdmin = async (req, res, next) => {
  try {
    const { status } = req.body;
    if (!['Active', 'Closed'].includes(status)) {
      throw new ApiError(400, 'Status must be Active or Closed.');
    }

    const job = await Job.findByIdAndUpdate(
      req.params.id,
      { $set: { status } },
      { new: true }
    )
      .populate('recruiterId', 'name email')
      .lean();

    if (!job) {
      throw new ApiError(404, 'Job posting not found.');
    }

    res.status(200).json(new ApiResponse(200, { job }, 'Job status updated'));
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Remove a job posting with cascade cleanup
 * @route   DELETE /api/admin/jobs/:id
 * @access  Private (Admin)
 */
const deleteJobAdmin = async (req, res, next) => {
  try {
    const job = await Job.findById(req.params.id).select('_id');
    if (!job) {
      throw new ApiError(404, 'Job posting not found.');
    }

    await Promise.all([
      Job.deleteOne({ _id: job._id }),
      JobMatch.deleteMany({ jobId: job._id }),
      Application.deleteMany({ jobId: job._id }),
      CandidateProfile.updateMany({ savedJobs: job._id }, { $pull: { savedJobs: job._id } }),
    ]);

    res.status(200).json(new ApiResponse(200, null, 'Job posting removed by administrator'));
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Monitor platform-wide job applications
 * @route   GET /api/admin/applications
 * @access  Private (Admin)
 */
const listAllApplications = async (req, res, next) => {
  try {
    const { status = '', q = '' } = req.query;

    const allApps = await Application.find({})
      .populate('jobId', 'title companyName sourcePlatform isExternal status')
      .populate('candidateId', 'name email')
      .populate('recruiterId', 'name email')
      .sort({ appliedAt: -1 })
      .lean();

    const summary = {
      total: allApps.length,
      Applied: 0,
      'Under Review': 0,
      Shortlisted: 0,
      'Interview Scheduled': 0,
      Accepted: 0,
      Rejected: 0,
    };

    for (const app of allApps) {
      if (summary[app.status] !== undefined) summary[app.status] += 1;
    }

    let filtered = allApps;
    if (status && APPLICATION_STATUSES.includes(status)) {
      filtered = filtered.filter((a) => a.status === status);
    }
    if (q && q.trim()) {
      const term = q.trim().toLowerCase();
      filtered = filtered.filter((a) =>
        [a.jobId?.title, a.jobId?.companyName, a.candidateId?.name, a.candidateId?.email]
          .filter(Boolean)
          .join(' ')
          .toLowerCase()
          .includes(term)
      );
    }

    res.status(200).json(
      new ApiResponse(
        200,
        { applications: filtered, summary },
        'Platform applications fetched successfully'
      )
    );
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    List all canonical skills from the Skill dictionary
 * @route   GET /api/admin/skills
 * @access  Private (Admin)
 */
const listSkills = async (req, res, next) => {
  try {
    await ensureDefaultSkillsSeeded();
    const { category = '', q = '' } = req.query;

    const filter = {};
    if (category && category.trim()) filter.category = category.trim();
    if (q && q.trim()) {
      const rx = new RegExp(escapeRegex(q.trim()), 'i');
      filter.$or = [{ name: rx }, { aliases: rx }, { category: rx }];
    }

    const skills = await Skill.find(filter).sort({ category: 1, name: 1 }).lean();
    res.status(200).json(
      new ApiResponse(200, { skills, total: skills.length }, 'Skills dictionary fetched')
    );
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Add a new canonical skill & aliases
 * @route   POST /api/admin/skills
 * @access  Private (Admin)
 */
const createSkill = async (req, res, next) => {
  try {
    const { name, category = 'Other', aliases = [] } = req.body;
    const trimmedName = String(name || '').trim();
    if (!trimmedName) {
      throw new ApiError(400, 'Skill name is required.');
    }

    const normalizedName = trimmedName.toLowerCase();
    const existing = await Skill.findOne({ normalizedName });
    if (existing) {
      throw new ApiError(409, 'This skill already exists in the dictionary.');
    }

    const cleanAliases = (Array.isArray(aliases) ? aliases : String(aliases).split(','))
      .map((a) => String(a).trim().toLowerCase())
      .filter((a) => a && a !== normalizedName);

    const skill = await Skill.create({
      name: trimmedName,
      normalizedName,
      category: String(category || 'Other').trim(),
      aliases: [...new Set(cleanAliases)],
    });

    res.status(201).json(new ApiResponse(201, { skill }, 'Skill added to dictionary'));
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update a skill entry
 * @route   PUT /api/admin/skills/:id
 * @access  Private (Admin)
 */
const updateSkill = async (req, res, next) => {
  try {
    const { name, category, aliases } = req.body;
    const skill = await Skill.findById(req.params.id);
    if (!skill) {
      throw new ApiError(404, 'Skill not found.');
    }

    if (name !== undefined && String(name).trim()) {
      const trimmed = String(name).trim();
      skill.name = trimmed;
      skill.normalizedName = trimmed.toLowerCase();
    }
    if (category !== undefined) {
      skill.category = String(category || 'Other').trim();
    }
    if (aliases !== undefined) {
      const cleanAliases = (Array.isArray(aliases) ? aliases : String(aliases).split(','))
        .map((a) => String(a).trim().toLowerCase())
        .filter((a) => a && a !== skill.normalizedName);
      skill.aliases = [...new Set(cleanAliases)];
    }

    await skill.save();
    res.status(200).json(new ApiResponse(200, { skill }, 'Skill updated successfully'));
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete a skill entry
 * @route   DELETE /api/admin/skills/:id
 * @access  Private (Admin)
 */
const deleteSkill = async (req, res, next) => {
  try {
    const skill = await Skill.findById(req.params.id).select('_id');
    if (!skill) {
      throw new ApiError(404, 'Skill not found.');
    }

    await Skill.deleteOne({ _id: skill._id });
    res.status(200).json(new ApiResponse(200, null, 'Skill deleted from dictionary'));
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Platform-wide MongoDB aggregation analytics for Admin
 * @route   GET /api/admin/analytics
 * @access  Private (Admin)
 */
const getAdminAnalytics = async (req, res, next) => {
  try {
    const days = Math.min(90, Math.max(7, parseInt(req.query.days, 10) || 14));
    const startDate = new Date();
    startDate.setUTCHours(0, 0, 0, 0);
    startDate.setUTCDate(startDate.getUTCDate() - (days - 1));

    const [
      usersByRoleAgg,
      jobsByPlatformAgg,
      appsByStatusAgg,
      userTrendAgg,
      appTrendAgg,
      topSkillsAgg,
    ] = await Promise.all([
      User.aggregate([
        { $group: { _id: '$role', count: { $sum: 1 } } },
      ]),
      Job.aggregate([
        {
          $group: {
            _id: { $ifNull: ['$sourcePlatform', 'CareerMatch'] },
            total: { $sum: 1 },
            active: { $sum: { $cond: [{ $eq: ['$status', 'Active'] }, 1, 0] } },
          },
        },
        { $sort: { total: -1 } },
      ]),
      Application.aggregate([
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
      User.aggregate([
        { $match: { createdAt: { $gte: startDate } } },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
            newUsers: { $sum: 1 },
          },
        },
      ]),
      Application.aggregate([
        { $match: { appliedAt: { $gte: startDate } } },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m-%d', date: '$appliedAt' } },
            applications: { $sum: 1 },
          },
        },
      ]),
      Job.aggregate([
        { $unwind: '$requiredSkills' },
        { $group: { _id: '$requiredSkills', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 10 },
      ]),
    ]);

    const roleMap = new Map(usersByRoleAgg.map((r) => [r._id, r.count]));
    const usersByRole = ['candidate', 'recruiter', 'admin'].map((role) => ({
      role: role.charAt(0).toUpperCase() + role.slice(1),
      count: roleMap.get(role) || 0,
    }));

    const statusMap = new Map(appsByStatusAgg.map((s) => [s._id, s.count]));
    const applicationsByStatus = APPLICATION_STATUSES.map((status) => ({
      status,
      count: statusMap.get(status) || 0,
    }));

    const userTrendMap = new Map(userTrendAgg.map((u) => [u._id, u.newUsers]));
    const appTrendMap = new Map(appTrendAgg.map((a) => [a._id, a.applications]));
    const dailyTrend = [];
    for (let i = 0; i < days; i += 1) {
      const d = new Date(startDate);
      d.setUTCDate(startDate.getUTCDate() + i);
      const isoDay = d.toISOString().slice(0, 10);
      dailyTrend.push({
        date: isoDay,
        label: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' }),
        newUsers: userTrendMap.get(isoDay) || 0,
        applications: appTrendMap.get(isoDay) || 0,
      });
    }

    res.status(200).json(
      new ApiResponse(
        200,
        {
          usersByRole,
          jobsByPlatform: jobsByPlatformAgg.map((j) => ({
            platform: j._id,
            total: j.total,
            active: j.active,
          })),
          applicationsByStatus,
          dailyTrend,
          topSkills: topSkillsAgg.map((s) => ({ skill: s._id, jobsCount: s.count })),
          windowDays: days,
        },
        'Platform analytics fetched successfully'
      )
    );
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAdminDashboard,
  listUsers,
  toggleUserActiveStatus,
  listAllJobs,
  updateJobStatusAdmin,
  deleteJobAdmin,
  listAllApplications,
  listSkills,
  createSkill,
  updateSkill,
  deleteSkill,
  getAdminAnalytics,
};
