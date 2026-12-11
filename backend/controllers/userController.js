const fs = require('fs');
const path = require('path');
const User = require('../models/User');
const CandidateProfile = require('../models/CandidateProfile');
const Resume = require('../models/Resume');
const JobMatch = require('../models/JobMatch');
const ApiError = require('../utils/ApiError');
const ApiResponse = require('../utils/ApiResponse');
const { normalizeSkillList } = require('../services/skillExtractor');
const { AVATAR_DIR, safeUnlink } = require('../middleware/uploadMiddleware');

/**
 * Cleanly sanitize array items for education, experience, projects, and certifications.
 */
const sanitizeEducation = (list = []) =>
  Array.isArray(list)
    ? list
        .map((item) => ({
          degree: String(item.degree || '').trim(),
          institution: String(item.institution || '').trim(),
          graduationYear: String(item.graduationYear || '').trim(),
          grade: String(item.grade || '').trim(),
        }))
        .filter((item) => item.degree || item.institution)
    : [];

const sanitizeExperience = (list = []) =>
  Array.isArray(list)
    ? list
        .map((item) => ({
          title: String(item.title || '').trim(),
          company: String(item.company || '').trim(),
          duration: String(item.duration || '').trim(),
          description: String(item.description || '').trim(),
          isInternship: Boolean(item.isInternship),
        }))
        .filter((item) => item.title || item.company)
    : [];

const sanitizeProjects = (list = []) =>
  Array.isArray(list)
    ? list
        .map((item) => ({
          title: String(item.title || '').trim(),
          description: String(item.description || '').trim(),
          techStack: Array.isArray(item.techStack)
            ? item.techStack.map((s) => String(s).trim()).filter(Boolean)
            : [],
          link: String(item.link || '').trim(),
        }))
        .filter((item) => item.title || item.description)
    : [];

const sanitizeCertifications = (list = []) =>
  Array.isArray(list)
    ? list
        .map((item) => ({
          name: String(item.name || '').trim(),
          issuer: String(item.issuer || '').trim(),
          year: String(item.year || '').trim(),
          credentialUrl: String(item.credentialUrl || '').trim(),
        }))
        .filter((item) => item.name)
    : [];

/**
 * @desc    Get current user's profile (and CandidateProfile + completion % for candidates)
 * @route   GET /api/users/profile
 * @access  Private
 */
const getProfile = async (req, res, next) => {
  try {
    const user = req.user;

    if (user.role !== 'candidate') {
      return res.status(200).json(
        new ApiResponse(200, { user, profile: null, profileCompletion: 100 }, 'Profile fetched successfully')
      );
    }

    let profile = await CandidateProfile.findOne({ userId: user._id });
    if (!profile) {
      profile = await CandidateProfile.create({ userId: user._id });
    }

    const resume = await Resume.findOne({ candidateId: user._id }).select(
      'originalFileName analysisStatus uploadedAt correctedData.skills'
    );

    const profileCompletion = CandidateProfile.calculateCompletion(
      user,
      profile,
      Boolean(resume)
    );

    res.status(200).json(
      new ApiResponse(
        200,
        {
          user,
          profile,
          resumeSummary: resume
            ? {
                _id: resume._id,
                originalFileName: resume.originalFileName,
                analysisStatus: resume.analysisStatus,
                uploadedAt: resume.uploadedAt,
                detectedSkillsCount: resume.correctedData?.skills?.length || 0,
              }
            : null,
          profileCompletion,
        },
        'Candidate profile fetched successfully'
      )
    );
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update current user's profile details
 * @route   PUT /api/users/profile
 * @access  Private
 */
const updateProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      throw new ApiError(404, 'User not found.');
    }

    const { name, email } = req.body;
    if (typeof name === 'string' && name.trim().length >= 2) {
      user.name = name.trim();
    }

    if (typeof email === 'string' && email.trim().toLowerCase() !== user.email) {
      const normalizedEmail = email.trim().toLowerCase();
      const existing = await User.findOne({ email: normalizedEmail, _id: { $ne: user._id } });
      if (existing) {
        throw new ApiError(409, 'Email address is already in use by another account.');
      }
      user.email = normalizedEmail;
    }

    await user.save();

    if (user.role !== 'candidate') {
      return res.status(200).json(
        new ApiResponse(200, { user, profile: null, profileCompletion: 100 }, 'Profile updated successfully')
      );
    }

    let profile = await CandidateProfile.findOne({ userId: user._id });
    if (!profile) {
      profile = new CandidateProfile({ userId: user._id });
    }

    const {
      phone,
      location,
      headline,
      skills,
      education,
      experience,
      projects,
      certifications,
      linkedin,
      github,
      portfolio,
    } = req.body;

    if (phone !== undefined) profile.phone = String(phone).trim();
    if (location !== undefined) profile.location = String(location).trim();
    if (headline !== undefined) profile.headline = String(headline).trim();
    if (linkedin !== undefined) profile.linkedin = String(linkedin).trim();
    if (github !== undefined) profile.github = String(github).trim();
    if (portfolio !== undefined) profile.portfolio = String(portfolio).trim();

    if (Array.isArray(skills)) {
      profile.skills = await normalizeSkillList(skills);
      await JobMatch.deleteMany({ candidateId: user._id });
    }
    if (education !== undefined) profile.education = sanitizeEducation(education);
    if (experience !== undefined) profile.experience = sanitizeExperience(experience);
    if (projects !== undefined) profile.projects = sanitizeProjects(projects);
    if (certifications !== undefined) profile.certifications = sanitizeCertifications(certifications);

    await profile.save();

    const hasResume = Boolean(await Resume.exists({ candidateId: user._id }));
    const profileCompletion = CandidateProfile.calculateCompletion(user, profile, hasResume);

    res.status(200).json(
      new ApiResponse(
        200,
        { user, profile, profileCompletion },
        'Profile updated successfully'
      )
    );
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Upload or replace candidate profile picture
 * @route   POST /api/users/profile-picture
 * @access  Private (Candidate)
 */
const uploadProfilePicture = async (req, res, next) => {
  try {
    if (!req.file) {
      throw new ApiError(400, 'Please select an image file.');
    }

    let profile = await CandidateProfile.findOne({ userId: req.user._id });
    if (!profile) {
      profile = new CandidateProfile({ userId: req.user._id });
    }

    // Remove previous avatar file if stored locally
    if (profile.profilePicture && profile.profilePicture.startsWith('/api/users/avatar/')) {
      const oldFilename = path.basename(profile.profilePicture);
      safeUnlink(path.join(AVATAR_DIR, oldFilename));
    }

    profile.profilePicture = `/api/users/avatar/${req.file.filename}`;
    await profile.save();

    res.status(200).json(
      new ApiResponse(
        200,
        { profilePicture: profile.profilePicture },
        'Profile picture updated successfully'
      )
    );
  } catch (error) {
    if (req.file?.path) safeUnlink(req.file.path);
    next(error);
  }
};

/**
 * @desc    Serve uploaded avatar image safely
 * @route   GET /api/users/avatar/:filename
 * @access  Public (safe image filename only)
 */
const serveAvatar = async (req, res, next) => {
  try {
    const safeFilename = path.basename(req.params.filename || '');
    const fullPath = path.join(AVATAR_DIR, safeFilename);

    if (!fs.existsSync(fullPath)) {
      throw new ApiError(404, 'Avatar image not found.');
    }

    res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
    res.sendFile(fullPath);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Change authenticated user's password
 * @route   PUT /api/users/change-password
 * @access  Private
 */
const changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;

    const user = await User.findById(req.user._id).select('+password');
    if (!user) {
      throw new ApiError(404, 'User not found.');
    }

    const isValid = await user.comparePassword(currentPassword);
    if (!isValid) {
      throw new ApiError(401, 'Current password is incorrect.');
    }

    user.password = newPassword;
    await user.save();

    res.status(200).json(new ApiResponse(200, null, 'Password updated successfully'));
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getProfile,
  updateProfile,
  uploadProfilePicture,
  serveAvatar,
  changePassword,
  sanitizeEducation,
  sanitizeExperience,
  sanitizeProjects,
  sanitizeCertifications,
};
