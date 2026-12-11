const { Application, APPLICATION_STATUSES } = require('../models/Application');
const Job = require('../models/Job');
const Resume = require('../models/Resume');
const ApiError = require('../utils/ApiError');
const ApiResponse = require('../utils/ApiResponse');
const { getCandidateVerifiedSkills, computeSkillMatch } = require('../services/jobMatching');

const WITHDRAW_BLOCKED_STATUSES = new Set(['Accepted', 'Rejected']);

/**
 * @desc    Submit a duplicate-safe job application for the logged-in candidate
 * @route   POST /api/applications
 * @access  Private (Candidate)
 */
const applyToJob = async (req, res, next) => {
  try {
    const { jobId, coverNote = '' } = req.body;

    const job = await Job.findById(jobId).lean();
    if (!job) {
      throw new ApiError(404, 'Job posting not found.');
    }

    if (job.status !== 'Active') {
      throw new ApiError(400, 'This job posting is closed and no longer accepting applications.');
    }

    if (job.applicationDeadline && new Date(job.applicationDeadline) < new Date()) {
      throw new ApiError(400, 'The application deadline for this job has passed.');
    }

    const existing = await Application.findOne({
      jobId: job._id,
      candidateId: req.user._id,
    }).lean();

    if (existing) {
      throw new ApiError(409, 'You have already applied to this job.');
    }

    const [candidateSkills, resume] = await Promise.all([
      getCandidateVerifiedSkills(req.user._id),
      Resume.findOne({ candidateId: req.user._id }).select('_id').lean(),
    ]);

    const match = await computeSkillMatch(candidateSkills, job.requiredSkills || []);
    const now = new Date();

    const application = await Application.create({
      jobId: job._id,
      candidateId: req.user._id,
      recruiterId: job.recruiterId || null,
      resumeId: resume?._id || null,
      coverNote: String(coverNote || '').trim(),
      status: 'Applied',
      matchingPercentage: match.matchingPercentage,
      matchedSkills: match.matchedSkills,
      missingSkills: match.missingSkills,
      statusHistory: [
        {
          status: 'Applied',
          changedAt: now,
          note: job.isExternal
            ? `Tracked external application (${job.sourcePlatform || 'External'})`
            : 'Application submitted',
        },
      ],
      appliedAt: now,
    });

    const populated = await Application.findById(application._id)
      .populate(
        'jobId',
        'title companyName companyLogo location employmentType salaryRange applicationDeadline status isExternal sourcePlatform externalUrl'
      )
      .populate('resumeId', 'originalFileName')
      .lean();

    res.status(201).json(
      new ApiResponse(201, { application: populated }, 'Job application submitted successfully')
    );
  } catch (error) {
    if (error.code === 11000) {
      return next(new ApiError(409, 'You have already applied to this job.'));
    }
    next(error);
  }
};

/**
 * @desc    Get all applications for the logged-in candidate with summary counts & filters
 * @route   GET /api/applications/my-applications
 * @access  Private (Candidate)
 */
const getMyApplications = async (req, res, next) => {
  try {
    const { status = '', q = '' } = req.query;

    const allApplications = await Application.find({ candidateId: req.user._id })
      .populate(
        'jobId',
        'title companyName companyLogo location employmentType salaryRange applicationDeadline status isExternal sourcePlatform externalUrl'
      )
      .populate('resumeId', 'originalFileName')
      .sort({ appliedAt: -1 })
      .lean();

    const summary = {
      total: allApplications.length,
      Applied: 0,
      'Under Review': 0,
      Shortlisted: 0,
      'Interview Scheduled': 0,
      Accepted: 0,
      Rejected: 0,
      pending: 0,
    };

    for (const app of allApplications) {
      if (summary[app.status] !== undefined) {
        summary[app.status] += 1;
      }
      if (!['Accepted', 'Rejected'].includes(app.status)) {
        summary.pending += 1;
      }
    }

    let filtered = allApplications;

    if (status && APPLICATION_STATUSES.includes(status)) {
      filtered = filtered.filter((app) => app.status === status);
    }

    if (q && q.trim()) {
      const term = q.trim().toLowerCase();
      filtered = filtered.filter((app) => {
        const title = (app.jobId?.title || '').toLowerCase();
        const company = (app.jobId?.companyName || '').toLowerCase();
        const location = (app.jobId?.location || '').toLowerCase();
        return title.includes(term) || company.includes(term) || location.includes(term);
      });
    }

    res.status(200).json(
      new ApiResponse(
        200,
        {
          applications: filtered,
          summary,
        },
        'Applications fetched successfully'
      )
    );
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get a single application by ID (candidate owner, job recruiter, or admin)
 * @route   GET /api/applications/:id
 * @access  Private
 */
const getApplicationById = async (req, res, next) => {
  try {
    const application = await Application.findById(req.params.id)
      .populate(
        'jobId',
        'title companyName companyLogo location employmentType salaryRange applicationDeadline status isExternal sourcePlatform externalUrl'
      )
      .populate('candidateId', 'name email')
      .populate('resumeId', 'originalFileName')
      .lean();

    if (!application) {
      throw new ApiError(404, 'Application not found.');
    }

    const isCandidateOwner =
      application.candidateId?._id?.toString() === req.user._id.toString();
    const isRecruiterOwner =
      Boolean(application.recruiterId) &&
      application.recruiterId.toString() === req.user._id.toString();
    const isAdmin = req.user.role === 'admin';

    if (!isCandidateOwner && !isRecruiterOwner && !isAdmin) {
      throw new ApiError(403, 'You are not authorized to view this application.');
    }

    res.status(200).json(
      new ApiResponse(200, { application }, 'Application fetched successfully')
    );
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Withdraw an active application (candidate owner only)
 * @route   DELETE /api/applications/:id/withdraw
 * @access  Private (Candidate)
 */
const withdrawApplication = async (req, res, next) => {
  try {
    const application = await Application.findById(req.params.id);
    if (!application) {
      throw new ApiError(404, 'Application not found.');
    }

    if (application.candidateId.toString() !== req.user._id.toString()) {
      throw new ApiError(403, 'You are not authorized to withdraw this application.');
    }

    if (WITHDRAW_BLOCKED_STATUSES.has(application.status)) {
      throw new ApiError(
        400,
        `Cannot withdraw an application that has already been ${application.status.toLowerCase()}.`
      );
    }

    await Application.deleteOne({ _id: application._id });

    res.status(200).json(
      new ApiResponse(200, null, 'Application withdrawn successfully')
    );
  } catch (error) {
    next(error);
  }
};

module.exports = {
  applyToJob,
  getMyApplications,
  getApplicationById,
  withdrawApplication,
};
