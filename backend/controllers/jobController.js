const Job = require('../models/Job');
const JobMatch = require('../models/JobMatch');
const { Application } = require('../models/Application');
const CandidateProfile = require('../models/CandidateProfile');
const CompanyProfile = require('../models/CompanyProfile');
const ApiError = require('../utils/ApiError');
const ApiResponse = require('../utils/ApiResponse');
const { normalizeSkillList, getSkillDictionary } = require('../services/skillExtractor');
const {
  getCandidateVerifiedSkills,
  computeSkillMatch,
  computeAndSaveMatchesForCandidate,
  invalidateMatchesForJob,
} = require('../services/jobMatching');
const {
  getExternalSourcesStatus,
  syncExternalJobs,
} = require('../services/externalJobsService');

const escapeRegex = (str = '') => String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * @desc    List jobs with search, filters, sorting, and pagination
 * @route   GET /api/jobs
 * @access  Public (enhanced if logged in as Candidate)
 */
const getJobs = async (req, res, next) => {
  try {
    const {
      q = '',
      location = '',
      skills = '',
      experience = '',
      employmentType = '',
      company = '',
      sourcePlatform = '',
      jobOrigin = 'all',
      status = 'Active',
      sort = 'newest',
      savedOnly = 'false',
      page = 1,
      limit = 10,
    } = req.query;

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 10));
    const skip = (pageNum - 1) * limitNum;

    const filter = {};
    if (status && ['Active', 'Closed'].includes(status)) {
      filter.status = status;
    }

    if (q.trim()) {
      const rx = new RegExp(escapeRegex(q.trim()), 'i');
      filter.$or = [{ title: rx }, { companyName: rx }, { description: rx }];
    }

    if (location.trim()) {
      filter.location = new RegExp(escapeRegex(location.trim()), 'i');
    }

    if (company.trim()) {
      filter.companyName = new RegExp(escapeRegex(company.trim()), 'i');
    }

    if (experience.trim()) {
      filter.experience = new RegExp(escapeRegex(experience.trim()), 'i');
    }

    if (employmentType.trim()) {
      filter.employmentType = employmentType.trim();
    }

    if (sourcePlatform.trim()) {
      filter.sourcePlatform = new RegExp(`^${escapeRegex(sourcePlatform.trim())}$`, 'i');
    }

    if (jobOrigin === 'internal') {
      filter.isExternal = { $ne: true };
    } else if (jobOrigin === 'external') {
      filter.isExternal = true;
    }

    if (skills.trim()) {
      const requestedSkills = skills
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const normalizedFilterSkills = await normalizeSkillList(requestedSkills);
      if (normalizedFilterSkills.length > 0) {
        filter.requiredSkills = {
          $in: normalizedFilterSkills.map((s) => new RegExp(`^${escapeRegex(s)}$`, 'i')),
        };
      }
    }

    let savedIdSet = new Set();
    let candidateSkills = [];

    if (req.user?.role === 'candidate') {
      const profile = await CandidateProfile.findOne({ userId: req.user._id })
        .select('savedJobs skills')
        .lean();
      if (profile?.savedJobs?.length) {
        savedIdSet = new Set(profile.savedJobs.map((id) => id.toString()));
      }
      candidateSkills = await getCandidateVerifiedSkills(req.user._id);

      if (savedOnly === 'true') {
        filter._id = { $in: profile?.savedJobs || [] };
      }
    }

    let sortObj = { createdAt: -1 };
    if (sort === 'oldest') sortObj = { createdAt: 1 };
    if (sort === 'deadline') sortObj = { applicationDeadline: 1 };

    const [jobs, total] = await Promise.all([
      Job.find(filter)
        .populate('recruiterId', 'name')
        .sort(sortObj)
        .skip(skip)
        .limit(limitNum)
        .lean(),
      Job.countDocuments(filter),
    ]);

    let dictionary = null;
    if (req.user?.role === 'candidate' && candidateSkills.length > 0) {
      dictionary = await getSkillDictionary();
    }

    const enrichedJobs = await Promise.all(
      jobs.map(async (job) => {
        const base = {
          ...job,
          isSaved: savedIdSet.has(job._id.toString()),
        };

        if (req.user?.role === 'candidate' && candidateSkills.length > 0) {
          base.match = await computeSkillMatch(
            candidateSkills,
            job.requiredSkills || [],
            dictionary
          );
        }

        return base;
      })
    );

    res.status(200).json(
      new ApiResponse(
        200,
        {
          jobs: enrichedJobs,
          pagination: {
            total,
            page: pageNum,
            limit: limitNum,
            totalPages: Math.max(1, Math.ceil(total / limitNum)),
          },
        },
        'Jobs fetched successfully'
      )
    );
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get personalized recommended jobs with match scores & missing skills
 * @route   GET /api/jobs/recommended
 * @access  Private (Candidate)
 */
const getRecommendedJobs = async (req, res, next) => {
  try {
    const now = new Date();
    const activeJobs = await Job.find({
      status: 'Active',
      applicationDeadline: { $gte: now },
    })
      .populate('recruiterId', 'name')
      .sort({ createdAt: -1 })
      .lean();

    const profile = await CandidateProfile.findOne({ userId: req.user._id })
      .select('savedJobs')
      .lean();
    const savedSet = new Set((profile?.savedJobs || []).map((id) => id.toString()));

    const { candidateSkills, recommendations } =
      await computeAndSaveMatchesForCandidate(req.user._id, activeJobs);

    const formatted = recommendations.map(({ job, match }) => ({
      job: {
        ...job,
        isSaved: savedSet.has(job._id.toString()),
      },
      matchingPercentage: match.matchingPercentage,
      matchedSkills: match.matchedSkills,
      missingSkills: match.missingSkills,
      requiredSkills: match.requiredSkills,
      explanation: match.explanation,
    }));

    res.status(200).json(
      new ApiResponse(
        200,
        {
          candidateSkills,
          totalJobsEvaluated: formatted.length,
          disclaimer:
            'Matching percentage reflects technical skill overlap between your verified skills and job requirements. It is NOT the probability of getting hired.',
          recommendations: formatted,
        },
        'Recommended jobs calculated successfully'
      )
    );
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get saved/bookmarked jobs for logged-in candidate
 * @route   GET /api/jobs/saved
 * @access  Private (Candidate)
 */
const getSavedJobs = async (req, res, next) => {
  try {
    const profile = await CandidateProfile.findOne({ userId: req.user._id })
      .populate({
        path: 'savedJobs',
        populate: { path: 'recruiterId', select: 'name' },
      })
      .lean();

    const savedJobs = (profile?.savedJobs || []).map((job) => ({
      ...job,
      isSaved: true,
    }));

    res.status(200).json(
      new ApiResponse(200, { jobs: savedJobs }, 'Saved jobs fetched successfully')
    );
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get jobs posted by the logged-in recruiter
 * @route   GET /api/jobs/my-jobs
 * @access  Private (Recruiter)
 */
const getMyRecruiterJobs = async (req, res, next) => {
  try {
    const jobs = await Job.find({ recruiterId: req.user._id }).sort({ createdAt: -1 }).lean();

    res.status(200).json(
      new ApiResponse(200, { jobs }, 'Recruiter jobs fetched successfully')
    );
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get complete job details by ID (with match breakdown for candidates)
 * @route   GET /api/jobs/:id
 * @access  Public (enhanced for Candidate)
 */
const getJobById = async (req, res, next) => {
  try {
    const job = await Job.findById(req.params.id)
      .populate('recruiterId', 'name email')
      .lean();

    if (!job) {
      throw new ApiError(404, 'Job posting not found.');
    }

    let isSaved = false;
    let match = null;
    let application = null;

    if (req.user?.role === 'candidate') {
      const [profile, candidateSkills, existingApp] = await Promise.all([
        CandidateProfile.findOne({ userId: req.user._id }).select('savedJobs').lean(),
        getCandidateVerifiedSkills(req.user._id),
        Application.findOne({ jobId: job._id, candidateId: req.user._id })
          .select('_id status appliedAt matchingPercentage')
          .lean(),
      ]);

      isSaved = Boolean(
        profile?.savedJobs?.some((id) => id.toString() === job._id.toString())
      );
      match = await computeSkillMatch(candidateSkills, job.requiredSkills || []);
      application = existingApp || null;
    }

    let companyProfile = null;
    if (job.recruiterId?._id) {
      companyProfile = await CompanyProfile.findOne({ recruiterId: job.recruiterId._id })
        .select('companyName industry website location companySize description companyLogo linkedin')
        .lean();
    }

    res.status(200).json(
      new ApiResponse(
        200,
        { job: { ...job, isSaved }, match, application, companyProfile },
        'Job details fetched successfully'
      )
    );
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Create a new job posting
 * @route   POST /api/jobs
 * @access  Private (Recruiter)
 */
const createJob = async (req, res, next) => {
  try {
    const {
      title,
      companyName = '',
      companyLogo = '',
      description,
      requiredSkills = [],
      experience = '0-2 years',
      location,
      employmentType = 'Full-time',
      salaryRange = {},
      applicationDeadline,
      status = 'Active',
    } = req.body;

    const companyProfile = await CompanyProfile.findOne({ recruiterId: req.user._id }).lean();
    const resolvedCompanyName = String(companyName || companyProfile?.companyName || '').trim();
    const resolvedCompanyLogo = String(companyLogo || companyProfile?.companyLogo || '').trim();

    if (!resolvedCompanyName) {
      throw new ApiError(400, 'Company name is required.');
    }

    const skillsArray = Array.isArray(requiredSkills)
      ? requiredSkills
      : String(requiredSkills)
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);

    const normalizedRequiredSkills = await normalizeSkillList(skillsArray);

    const deadlineDate = new Date(applicationDeadline);
    if (Number.isNaN(deadlineDate.getTime())) {
      throw new ApiError(400, 'Please provide a valid application deadline date.');
    }

    const job = await Job.create({
      recruiterId: req.user._id,
      title: title.trim(),
      companyName: resolvedCompanyName,
      companyLogo: resolvedCompanyLogo,
      description: description.trim(),
      requiredSkills: normalizedRequiredSkills,
      experience: String(experience).trim(),
      location: location.trim(),
      employmentType,
      salaryRange: {
        min: Number(salaryRange?.min) || 0,
        max: Number(salaryRange?.max) || 0,
        currency: String(salaryRange?.currency || 'INR').trim(),
      },
      applicationDeadline: deadlineDate,
      status: ['Active', 'Closed'].includes(status) ? status : 'Active',
    });

    res.status(201).json(
      new ApiResponse(201, { job }, 'Job posting created successfully')
    );
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update an existing job posting (owner recruiter only)
 * @route   PUT /api/jobs/:id
 * @access  Private (Recruiter)
 */
const updateJob = async (req, res, next) => {
  try {
    const job = await Job.findById(req.params.id);
    if (!job) {
      throw new ApiError(404, 'Job posting not found.');
    }

    if (!job.recruiterId || job.recruiterId.toString() !== req.user._id.toString()) {
      throw new ApiError(403, 'You are not authorized to modify this job posting.');
    }

    const {
      title,
      companyName,
      companyLogo,
      description,
      requiredSkills,
      experience,
      location,
      employmentType,
      salaryRange,
      applicationDeadline,
      status,
    } = req.body;

    if (title !== undefined) job.title = title.trim();
    if (companyName !== undefined) job.companyName = companyName.trim();
    if (companyLogo !== undefined) job.companyLogo = String(companyLogo).trim();
    if (description !== undefined) job.description = description.trim();
    if (experience !== undefined) job.experience = String(experience).trim();
    if (location !== undefined) job.location = location.trim();
    if (employmentType !== undefined) job.employmentType = employmentType;
    if (status !== undefined && ['Active', 'Closed'].includes(status)) job.status = status;

    if (salaryRange !== undefined) {
      job.salaryRange = {
        min: Number(salaryRange?.min) || 0,
        max: Number(salaryRange?.max) || 0,
        currency: String(salaryRange?.currency || job.salaryRange?.currency || 'INR').trim(),
      };
    }

    if (applicationDeadline !== undefined) {
      const deadlineDate = new Date(applicationDeadline);
      if (Number.isNaN(deadlineDate.getTime())) {
        throw new ApiError(400, 'Please provide a valid application deadline date.');
      }
      job.applicationDeadline = deadlineDate;
    }

    if (requiredSkills !== undefined) {
      const skillsArray = Array.isArray(requiredSkills)
        ? requiredSkills
        : String(requiredSkills)
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean);
      job.requiredSkills = await normalizeSkillList(skillsArray);
      await invalidateMatchesForJob(job._id);
    }

    await job.save();

    res.status(200).json(new ApiResponse(200, { job }, 'Job posting updated successfully'));
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete a job posting (owner recruiter or admin)
 * @route   DELETE /api/jobs/:id
 * @access  Private (Recruiter owner or Admin)
 */
const deleteJob = async (req, res, next) => {
  try {
    const job = await Job.findById(req.params.id);
    if (!job) {
      throw new ApiError(404, 'Job posting not found.');
    }

    const isOwner = Boolean(job.recruiterId && job.recruiterId.toString() === req.user._id.toString());
    const isAdmin = req.user.role === 'admin';

    if (!isOwner && !isAdmin) {
      throw new ApiError(403, 'You are not authorized to delete this job posting.');
    }

    await Promise.all([
      Job.deleteOne({ _id: job._id }),
      JobMatch.deleteMany({ jobId: job._id }),
      Application.deleteMany({ jobId: job._id }),
      CandidateProfile.updateMany({ savedJobs: job._id }, { $pull: { savedJobs: job._id } }),
    ]);

    res.status(200).json(new ApiResponse(200, null, 'Job posting deleted successfully'));
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Save or unsave (bookmark) a job for the logged-in candidate
 * @route   POST /api/jobs/:id/save
 * @access  Private (Candidate)
 */
const toggleSaveJob = async (req, res, next) => {
  try {
    const job = await Job.findById(req.params.id).select('_id');
    if (!job) {
      throw new ApiError(404, 'Job posting not found.');
    }

    let profile = await CandidateProfile.findOne({ userId: req.user._id });
    if (!profile) {
      profile = new CandidateProfile({ userId: req.user._id });
    }

    const exists = profile.savedJobs.some((id) => id.toString() === job._id.toString());
    if (exists) {
      profile.savedJobs = profile.savedJobs.filter((id) => id.toString() !== job._id.toString());
    } else {
      profile.savedJobs.push(job._id);
    }

    await profile.save();

    res.status(200).json(
      new ApiResponse(
        200,
        { isSaved: !exists },
        exists ? 'Job removed from saved list' : 'Job saved successfully'
      )
    );
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    List supported external job platforms and configuration status
 * @route   GET /api/jobs/external/sources
 * @access  Public
 */
const getExternalSources = async (_req, res, next) => {
  try {
    const sources = getExternalSourcesStatus();
    res.status(200).json(
      new ApiResponse(200, { sources }, 'External job sources fetched successfully')
    );
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Fetch and cache external platform jobs into MongoDB Job collection
 * @route   POST /api/jobs/external/sync
 * @access  Private (Authenticated users)
 */
const syncExternalPlatformJobs = async (req, res, next) => {
  try {
    const { query = 'developer', location = '', limitPerSource = 10, providers = [] } = req.body || {};
    const safeLimit = Math.min(20, Math.max(1, parseInt(limitPerSource, 10) || 10));

    const result = await syncExternalJobs({
      query: String(query || 'developer'),
      location: String(location || ''),
      limitPerSource: safeLimit,
      providers: Array.isArray(providers) ? providers : [],
    });

    res.status(200).json(
      new ApiResponse(
        200,
        result,
        `Synced ${result.totalFetched} external job(s) (${result.upsertedCount} new, ${result.modifiedCount} updated)`
      )
    );
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getJobs,
  getRecommendedJobs,
  getSavedJobs,
  getMyRecruiterJobs,
  getExternalSources,
  syncExternalPlatformJobs,
  getJobById,
  createJob,
  updateJob,
  deleteJob,
  toggleSaveJob,
};
