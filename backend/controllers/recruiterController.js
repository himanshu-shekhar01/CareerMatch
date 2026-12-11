const path = require('path');
const mongoose = require('mongoose');
const CompanyProfile = require('../models/CompanyProfile');
const Job = require('../models/Job');
const { Application, APPLICATION_STATUSES } = require('../models/Application');
const CandidateProfile = require('../models/CandidateProfile');
const Resume = require('../models/Resume');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const ApiResponse = require('../utils/ApiResponse');
const { normalizeSkillList } = require('../services/skillExtractor');
const { AVATAR_DIR, safeUnlink } = require('../middleware/uploadMiddleware');

/**
 * @desc    Get recruiter dashboard metrics (jobs + application pipeline counts)
 * @route   GET /api/recruiter/dashboard
 * @access  Private (Recruiter)
 */
const getRecruiterDashboard = async (req, res, next) => {
  try {
    const [jobs, applications, companyProfile] = await Promise.all([
      Job.find({ recruiterId: req.user._id }).select('status').lean(),
      Application.find({ recruiterId: req.user._id }).select('status').lean(),
      CompanyProfile.findOne({ recruiterId: req.user._id }).select('_id companyName companyLogo').lean(),
    ]);

    const jobStats = {
      totalJobs: jobs.length,
      activeJobs: jobs.filter((j) => j.status === 'Active').length,
      closedJobs: jobs.filter((j) => j.status === 'Closed').length,
    };

    const appStats = {
      totalApplications: applications.length,
      Applied: 0,
      'Under Review': 0,
      Shortlisted: 0,
      'Interview Scheduled': 0,
      Accepted: 0,
      Rejected: 0,
      pending: 0,
    };

    for (const app of applications) {
      if (appStats[app.status] !== undefined) {
        appStats[app.status] += 1;
      }
      if (!['Accepted', 'Rejected'].includes(app.status)) {
        appStats.pending += 1;
      }
    }

    res.status(200).json(
      new ApiResponse(
        200,
        {
          ...jobStats,
          ...appStats,
          companyProfile: companyProfile || null,
        },
        'Recruiter dashboard summary fetched successfully'
      )
    );
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get company profile for logged-in recruiter
 * @route   GET /api/recruiter/company
 * @access  Private (Recruiter)
 */
const getCompanyProfile = async (req, res, next) => {
  try {
    const company = await CompanyProfile.findOne({ recruiterId: req.user._id }).lean();

    res.status(200).json(
      new ApiResponse(
        200,
        { company: company || null },
        company ? 'Company profile fetched successfully' : 'No company profile saved yet'
      )
    );
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Create or update recruiter company profile (with automatic branding sync to posted jobs)
 * @route   PUT /api/recruiter/company
 * @access  Private (Recruiter)
 */
const upsertCompanyProfile = async (req, res, next) => {
  try {
    const {
      companyName,
      industry,
      website,
      location,
      companySize,
      foundedYear,
      companyLogo,
      description,
      linkedin,
      syncJobs = true,
    } = req.body;

    const trimmedName = String(companyName || '').trim();
    if (!trimmedName) {
      throw new ApiError(400, 'Company name is required.');
    }

    const updatePayload = { companyName: trimmedName };
    if (industry !== undefined) updatePayload.industry = String(industry).trim();
    if (website !== undefined) updatePayload.website = String(website).trim();
    if (location !== undefined) updatePayload.location = String(location).trim();
    if (companySize !== undefined) updatePayload.companySize = String(companySize).trim();
    if (foundedYear !== undefined) updatePayload.foundedYear = String(foundedYear).trim();
    if (companyLogo !== undefined) updatePayload.companyLogo = String(companyLogo).trim();
    if (description !== undefined) updatePayload.description = String(description).trim();
    if (linkedin !== undefined) updatePayload.linkedin = String(linkedin).trim();

    const company = await CompanyProfile.findOneAndUpdate(
      { recruiterId: req.user._id },
      { $set: updatePayload, $setOnInsert: { recruiterId: req.user._id } },
      { new: true, upsert: true, runValidators: true }
    );

    let jobsUpdated = 0;
    if (syncJobs) {
      const jobSync = await Job.updateMany(
        { recruiterId: req.user._id, isExternal: { $ne: true } },
        {
          $set: {
            companyName: company.companyName,
            companyLogo: company.companyLogo,
          },
        }
      );
      jobsUpdated = jobSync.modifiedCount || 0;
    }

    res.status(200).json(
      new ApiResponse(
        200,
        { company, jobsUpdated },
        'Company profile saved successfully'
      )
    );
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Upload company logo image and update CompanyProfile + existing posted jobs
 * @route   POST /api/recruiter/company/logo
 * @access  Private (Recruiter)
 */
const uploadCompanyLogo = async (req, res, next) => {
  try {
    if (!req.file) {
      throw new ApiError(400, 'Please select a company logo image to upload.');
    }

    const logoUrl = `/api/users/avatar/${req.file.filename}`;
    const existing = await CompanyProfile.findOne({ recruiterId: req.user._id });

    if (existing?.companyLogo && existing.companyLogo.startsWith('/api/users/avatar/')) {
      const prevFile = path.basename(existing.companyLogo);
      safeUnlink(path.join(AVATAR_DIR, prevFile));
    }

    if (existing) {
      existing.companyLogo = logoUrl;
      await existing.save();
    }

    await Job.updateMany(
      { recruiterId: req.user._id, isExternal: { $ne: true } },
      { $set: { companyLogo: logoUrl } }
    );

    res.status(200).json(
      new ApiResponse(
        200,
        { companyLogo: logoUrl, company: existing || null },
        'Company logo uploaded successfully'
      )
    );
  } catch (error) {
    if (req.file?.path) safeUnlink(req.file.path);
    next(error);
  }
};

/**
 * @desc    List and filter applicants for the logged-in recruiter's jobs
 * @route   GET /api/recruiter/applicants
 * @route   GET /api/recruiter/jobs/:jobId/applicants
 * @access  Private (Recruiter)
 */
const getRecruiterApplicants = async (req, res, next) => {
  try {
    const jobId = req.params.jobId || req.query.jobId || '';
    const { status = '', skills = '', minMatch = '', q = '' } = req.query;

    const filter = { recruiterId: req.user._id };
    if (jobId) {
      filter.jobId = jobId;
    }
    if (status && APPLICATION_STATUSES.includes(status)) {
      filter.status = status;
    }
    if (minMatch !== '' && !Number.isNaN(Number(minMatch))) {
      filter.matchingPercentage = { $gte: Number(minMatch) };
    }

    const applications = await Application.find(filter)
      .populate('jobId', 'title companyName location employmentType requiredSkills status')
      .populate('candidateId', 'name email')
      .populate('resumeId', 'originalFileName analysisStatus uploadedAt')
      .sort({ matchingPercentage: -1, appliedAt: -1 })
      .lean();

    const candidateIds = [
      ...new Set(applications.map((a) => a.candidateId?._id?.toString()).filter(Boolean)),
    ];

    const profiles = await CandidateProfile.find({ userId: { $in: candidateIds } })
      .select(
        'userId phone location headline profilePicture skills education experience projects certifications linkedin github portfolio'
      )
      .lean();

    const profileMap = new Map(profiles.map((p) => [p.userId.toString(), p]));

    let requestedSkills = [];
    if (skills && skills.trim()) {
      requestedSkills = await normalizeSkillList(
        skills
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
      );
    }

    const searchLower = q.trim().toLowerCase();

    const enriched = applications
      .map((app) => {
        const candId = app.candidateId?._id?.toString();
        const profile = candId ? profileMap.get(candId) || null : null;
        return {
          ...app,
          candidateProfile: profile,
        };
      })
      .filter((app) => {
        if (requestedSkills.length > 0) {
          const candSkillsLower = new Set(
            [
              ...(app.candidateProfile?.skills || []),
              ...(app.matchedSkills || []),
            ].map((s) => s.toLowerCase())
          );
          const hasAnyRequested = requestedSkills.some((reqSkill) =>
            candSkillsLower.has(reqSkill.toLowerCase())
          );
          if (!hasAnyRequested) return false;
        }

        if (searchLower) {
          const hay = [
            app.candidateId?.name,
            app.candidateId?.email,
            app.candidateProfile?.headline,
            app.candidateProfile?.location,
            app.jobId?.title,
          ]
            .filter(Boolean)
            .join(' ')
            .toLowerCase();
          if (!hay.includes(searchLower)) return false;
        }

        return true;
      });

    res.status(200).json(
      new ApiResponse(
        200,
        { applicants: enriched, total: enriched.length },
        'Applicants fetched successfully'
      )
    );
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update an applicant's status, recruiter notes, or interview details
 * @route   PATCH /api/recruiter/applications/:id/status
 * @access  Private (Recruiter owner)
 */
const updateApplicationStatus = async (req, res, next) => {
  try {
    const { status, recruiterNotes, interviewDetails, note = '' } = req.body;

    if (!status || !APPLICATION_STATUSES.includes(status)) {
      throw new ApiError(400, 'Please provide a valid application status.');
    }

    const application = await Application.findById(req.params.id);
    if (!application) {
      throw new ApiError(404, 'Application not found.');
    }

    if (!application.recruiterId || application.recruiterId.toString() !== req.user._id.toString()) {
      throw new ApiError(403, 'You are not authorized to update this application.');
    }

    application.status = status;

    if (recruiterNotes !== undefined) {
      application.recruiterNotes = String(recruiterNotes).trim();
    }

    if (interviewDetails && typeof interviewDetails === 'object') {
      const parsedDate = interviewDetails.date ? new Date(interviewDetails.date) : null;
      if (interviewDetails.date && Number.isNaN(parsedDate.getTime())) {
        throw new ApiError(400, 'Please provide a valid interview date.');
      }
      application.interviewDetails = {
        date: parsedDate,
        mode: String(interviewDetails.mode || '').trim(),
        meetingLink: String(interviewDetails.meetingLink || '').trim(),
        notes: String(interviewDetails.notes || '').trim(),
      };
    }

    application.statusHistory.push({
      status,
      changedAt: new Date(),
      note:
        String(note || '').trim() ||
        (status === 'Interview Scheduled' && application.interviewDetails?.date
          ? `Interview scheduled for ${application.interviewDetails.date.toLocaleString()}`
          : `Status updated to ${status}`),
    });

    await application.save();

    const updated = await Application.findById(application._id)
      .populate('jobId', 'title companyName location employmentType requiredSkills status')
      .populate('candidateId', 'name email')
      .populate('resumeId', 'originalFileName analysisStatus uploadedAt')
      .lean();

    res.status(200).json(
      new ApiResponse(200, { application: updated }, 'Application status updated successfully')
    );
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Search active candidates by skills, location, and keywords
 * @route   GET /api/recruiter/candidates
 * @access  Private (Recruiter)
 */
const searchCandidates = async (req, res, next) => {
  try {
    const { skills = '', location = '', q = '', hasResume = 'false' } = req.query;

    const activeCandidateUsers = await User.find({ role: 'candidate', isActive: true })
      .select('name email createdAt')
      .lean();
    const userMap = new Map(activeCandidateUsers.map((u) => [u._id.toString(), u]));
    const activeIds = activeCandidateUsers.map((u) => u._id);

    const profileFilter = { userId: { $in: activeIds } };
    if (location && location.trim()) {
      profileFilter.location = new RegExp(location.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    }

    const [profiles, resumes] = await Promise.all([
      CandidateProfile.find(profileFilter).lean(),
      Resume.find({ candidateId: { $in: activeIds } })
        .select('candidateId originalFileName analysisStatus uploadedAt')
        .lean(),
    ]);

    const resumeMap = new Map(resumes.map((r) => [r.candidateId.toString(), r]));

    let requestedSkills = [];
    if (skills && skills.trim()) {
      requestedSkills = await normalizeSkillList(
        skills
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
      );
    }

    const searchLower = q.trim().toLowerCase();

    const results = profiles
      .map((profile) => {
        const user = userMap.get(profile.userId.toString());
        const resume = resumeMap.get(profile.userId.toString()) || null;
        if (!user) return null;

        const profileSkillsLower = new Set((profile.skills || []).map((s) => s.toLowerCase()));
        const matchedRequestedSkills = requestedSkills.filter((reqSkill) =>
          profileSkillsLower.has(reqSkill.toLowerCase())
        );

        return {
          _id: profile._id,
          candidateId: user._id,
          name: user.name,
          email: user.email,
          headline: profile.headline,
          location: profile.location,
          profilePicture: profile.profilePicture,
          skills: profile.skills || [],
          education: profile.education || [],
          experience: profile.experience || [],
          projects: profile.projects || [],
          certifications: profile.certifications || [],
          linkedin: profile.linkedin,
          github: profile.github,
          portfolio: profile.portfolio,
          hasResume: Boolean(resume),
          resumeSummary: resume
            ? {
                originalFileName: resume.originalFileName,
                analysisStatus: resume.analysisStatus,
              }
            : null,
          matchedRequestedSkills,
          matchCount: matchedRequestedSkills.length,
        };
      })
      .filter(Boolean)
      .filter((cand) => {
        if (hasResume === 'true' && !cand.hasResume) return false;
        if (requestedSkills.length > 0 && cand.matchCount === 0) return false;
        if (searchLower) {
          const hay = [
            cand.name,
            cand.headline,
            cand.location,
            ...(cand.skills || []),
            ...(cand.experience || []).map((e) => `${e.title} ${e.company} ${e.duration}`),
            ...(cand.projects || []).map((p) => `${p.title} ${p.description}`),
          ]
            .filter(Boolean)
            .join(' ')
            .toLowerCase();
          if (!hay.includes(searchLower)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (b.matchCount !== a.matchCount) return b.matchCount - a.matchCount;
        return (b.skills?.length || 0) - (a.skills?.length || 0);
      });

    res.status(200).json(
      new ApiResponse(
        200,
        { candidates: results, total: results.length, searchedSkills: requestedSkills },
        'Candidates fetched successfully'
      )
    );
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    MongoDB aggregation-powered analytics for recruiter jobs & applicant pipeline
 * @route   GET /api/recruiter/analytics
 * @access  Private (Recruiter)
 */
const getRecruiterAnalytics = async (req, res, next) => {
  try {
    const recruiterObjectId = new mongoose.Types.ObjectId(req.user._id);
    const days = Math.min(90, Math.max(7, parseInt(req.query.days, 10) || 14));

    const startDate = new Date();
    startDate.setUTCHours(0, 0, 0, 0);
    startDate.setUTCDate(startDate.getUTCDate() - (days - 1));

    const [
      jobOverviewAgg,
      statusAgg,
      jobPerformanceAgg,
      trendAgg,
      topRequiredSkillsAgg,
      topMatchedSkillsAgg,
    ] = await Promise.all([
      Job.aggregate([
        { $match: { recruiterId: recruiterObjectId } },
        {
          $group: {
            _id: null,
            totalJobs: { $sum: 1 },
            activeJobs: { $sum: { $cond: [{ $eq: ['$status', 'Active'] }, 1, 0] } },
            closedJobs: { $sum: { $cond: [{ $eq: ['$status', 'Closed'] }, 1, 0] } },
          },
        },
      ]),

      Application.aggregate([
        { $match: { recruiterId: recruiterObjectId } },
        {
          $group: {
            _id: '$status',
            count: { $sum: 1 },
            avgMatch: { $avg: '$matchingPercentage' },
          },
        },
      ]),

      Job.aggregate([
        { $match: { recruiterId: recruiterObjectId } },
        {
          $lookup: {
            from: 'applications',
            localField: '_id',
            foreignField: 'jobId',
            as: 'apps',
          },
        },
        {
          $project: {
            title: 1,
            status: 1,
            createdAt: 1,
            applicantsCount: { $size: '$apps' },
            shortlistedCount: {
              $size: {
                $filter: {
                  input: '$apps',
                  as: 'a',
                  cond: {
                    $in: [
                      '$$a.status',
                      ['Shortlisted', 'Interview Scheduled', 'Accepted'],
                    ],
                  },
                },
              },
            },
            avgMatchScore: {
              $cond: [
                { $gt: [{ $size: '$apps' }, 0] },
                { $round: [{ $avg: '$apps.matchingPercentage' }, 0] },
                0,
              ],
            },
          },
        },
        { $sort: { applicantsCount: -1, createdAt: -1 } },
        { $limit: 10 },
      ]),

      Application.aggregate([
        {
          $match: {
            recruiterId: recruiterObjectId,
            appliedAt: { $gte: startDate },
          },
        },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m-%d', date: '$appliedAt' } },
            applications: { $sum: 1 },
            avgMatch: { $avg: '$matchingPercentage' },
          },
        },
        { $sort: { _id: 1 } },
      ]),

      Job.aggregate([
        { $match: { recruiterId: recruiterObjectId } },
        { $unwind: '$requiredSkills' },
        { $group: { _id: '$requiredSkills', demandedCount: { $sum: 1 } } },
        { $sort: { demandedCount: -1 } },
        { $limit: 8 },
      ]),

      Application.aggregate([
        { $match: { recruiterId: recruiterObjectId } },
        { $unwind: '$matchedSkills' },
        { $group: { _id: '$matchedSkills', matchedCount: { $sum: 1 } } },
      ]),
    ]);

    const jobOverview = jobOverviewAgg[0] || {
      totalJobs: 0,
      activeJobs: 0,
      closedJobs: 0,
    };

    const statusCountsMap = new Map(statusAgg.map((s) => [s._id, s]));
    const statusBreakdown = APPLICATION_STATUSES.map((status) => ({
      status,
      count: statusCountsMap.get(status)?.count || 0,
      avgMatch: Math.round(statusCountsMap.get(status)?.avgMatch || 0),
    }));

    const totalApplications = statusBreakdown.reduce((acc, item) => acc + item.count, 0);
    const progressedCount = statusBreakdown
      .filter((s) => ['Shortlisted', 'Interview Scheduled', 'Accepted'].includes(s.status))
      .reduce((acc, item) => acc + item.count, 0);

    const weightedMatchSum = statusAgg.reduce(
      (acc, item) => acc + (item.avgMatch || 0) * (item.count || 0),
      0
    );
    const avgMatchScore =
      totalApplications > 0 ? Math.round(weightedMatchSum / totalApplications) : 0;
    const shortlistRate =
      totalApplications > 0 ? Math.round((progressedCount / totalApplications) * 100) : 0;

    // Zero-fill daily application timeline
    const trendMap = new Map(trendAgg.map((t) => [t._id, t]));
    const applicationTrend = [];
    for (let i = 0; i < days; i += 1) {
      const d = new Date(startDate);
      d.setUTCDate(startDate.getUTCDate() + i);
      const isoDay = d.toISOString().slice(0, 10);
      const entry = trendMap.get(isoDay);
      applicationTrend.push({
        date: isoDay,
        label: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' }),
        applications: entry?.applications || 0,
        avgMatch: entry ? Math.round(entry.avgMatch || 0) : 0,
      });
    }

    const matchedSkillMap = new Map(
      topMatchedSkillsAgg.map((m) => [m._id.toLowerCase(), m.matchedCount])
    );
    const skillDemand = topRequiredSkillsAgg.map((item) => ({
      skill: item._id,
      jobDemand: item.demandedCount,
      applicantMatches: matchedSkillMap.get(item._id.toLowerCase()) || 0,
    }));

    const jobPerformance = jobPerformanceAgg.map((j) => ({
      jobId: j._id,
      title: j.title.length > 24 ? `${j.title.slice(0, 22)}…` : j.title,
      fullTitle: j.title,
      status: j.status,
      applicants: j.applicantsCount,
      shortlisted: j.shortlistedCount,
      avgMatchScore: j.avgMatchScore,
    }));

    res.status(200).json(
      new ApiResponse(
        200,
        {
          overview: {
            totalJobs: jobOverview.totalJobs,
            activeJobs: jobOverview.activeJobs,
            closedJobs: jobOverview.closedJobs,
            totalApplications,
            shortlistedPipeline: progressedCount,
            shortlistRate,
            avgMatchScore,
          },
          statusBreakdown,
          jobPerformance,
          applicationTrend,
          skillDemand,
          windowDays: days,
        },
        'Recruiter analytics computed successfully'
      )
    );
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getRecruiterDashboard,
  getCompanyProfile,
  upsertCompanyProfile,
  uploadCompanyLogo,
  getRecruiterApplicants,
  updateApplicationStatus,
  searchCandidates,
  getRecruiterAnalytics,
};
