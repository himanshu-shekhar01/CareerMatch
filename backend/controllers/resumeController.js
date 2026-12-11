const fs = require('fs');
const Resume = require('../models/Resume');
const CandidateProfile = require('../models/CandidateProfile');
const Job = require('../models/Job');
const JobMatch = require('../models/JobMatch');
const { Application } = require('../models/Application');
const ApiError = require('../utils/ApiError');
const ApiResponse = require('../utils/ApiResponse');
const { parseResumePdf } = require('../services/resumeParser');
const { evaluateResumeForJob } = require('../services/resumeEvaluator');
const { normalizeSkillList } = require('../services/skillExtractor');
const { safeUnlink } = require('../middleware/uploadMiddleware');
const {
  sanitizeEducation,
  sanitizeExperience,
  sanitizeProjects,
  sanitizeCertifications,
} = require('./userController');

/**
 * Sync non-empty resume fields into CandidateProfile only for fields
 * that are currently empty, or overwrite when explicitly requested.
 */
const syncProfileWithResumeData = async (userId, data, overwriteExisting = false) => {
  let profile = await CandidateProfile.findOne({ userId });
  if (!profile) {
    profile = new CandidateProfile({ userId });
  }

  if (data.phone && (overwriteExisting || !profile.phone)) {
    profile.phone = data.phone;
  }
  if (Array.isArray(data.skills) && data.skills.length > 0 && (overwriteExisting || profile.skills.length === 0)) {
    profile.skills = data.skills;
  }
  if (Array.isArray(data.education) && data.education.length > 0 && (overwriteExisting || profile.education.length === 0)) {
    profile.education = data.education;
  }
  if (Array.isArray(data.experience) && data.experience.length > 0 && (overwriteExisting || profile.experience.length === 0)) {
    profile.experience = data.experience;
  }
  if (Array.isArray(data.projects) && data.projects.length > 0 && (overwriteExisting || profile.projects.length === 0)) {
    profile.projects = data.projects;
  }
  if (
    Array.isArray(data.certifications) &&
    data.certifications.length > 0 &&
    (overwriteExisting || profile.certifications.length === 0)
  ) {
    profile.certifications = data.certifications;
  }

  await profile.save();
  return profile;
};

/**
 * Format Resume document cleanly for API responses.
 */
const formatResumeResponse = (resume) => ({
  _id: resume._id,
  candidateId: resume.candidateId,
  originalFileName: resume.originalFileName,
  fileSize: resume.fileSize,
  mimeType: resume.mimeType,
  extractedData: resume.extractedData,
  correctedData: resume.correctedData,
  hasManualCorrections: resume.hasManualCorrections,
  analysisStatus: resume.analysisStatus,
  analysisMessage: resume.analysisMessage,
  uploadedAt: resume.uploadedAt,
  updatedAt: resume.updatedAt,
});

/**
 * @desc    Upload (or replace) candidate PDF resume and run initial analysis
 * @route   POST /api/resumes/upload
 * @access  Private (Candidate)
 */
const uploadResume = async (req, res, next) => {
  try {
    if (!req.file) {
      throw new ApiError(400, 'Please select a PDF resume to upload.');
    }

    const existing = await Resume.findOne({ candidateId: req.user._id });
    const parsed = await parseResumePdf(req.file.path);

    // Replace previous file on disk only after the new upload & parse succeeds
    if (existing?.filePath && existing.filePath !== req.file.path) {
      safeUnlink(existing.filePath);
    }

    const preserveManual =
      existing?.hasManualCorrections && req.body?.overwriteCorrected !== 'true';

    let resume;
    if (existing) {
      existing.originalFileName = req.file.originalname;
      existing.storedFileName = req.file.filename;
      existing.filePath = req.file.path;
      existing.fileSize = req.file.size;
      existing.mimeType = req.file.mimetype;
      existing.extractedText = parsed.extractedText;
      existing.extractedData = parsed.extractedData;
      existing.analysisStatus = parsed.analysisStatus;
      existing.analysisMessage = parsed.analysisMessage;
      existing.uploadedAt = new Date();

      // Never overwrite manually corrected data unless user explicitly requests it
      if (!preserveManual) {
        existing.correctedData = parsed.extractedData;
        existing.hasManualCorrections = false;
      }

      resume = await existing.save();
    } else {
      resume = await Resume.create({
        candidateId: req.user._id,
        originalFileName: req.file.originalname,
        storedFileName: req.file.filename,
        filePath: req.file.path,
        fileSize: req.file.size,
        mimeType: req.file.mimetype,
        extractedText: parsed.extractedText,
        extractedData: parsed.extractedData,
        correctedData: parsed.extractedData,
        hasManualCorrections: false,
        analysisStatus: parsed.analysisStatus,
        analysisMessage: parsed.analysisMessage,
        uploadedAt: new Date(),
      });
    }

    // Gently populate empty CandidateProfile fields from the newly parsed resume
    if (parsed.analysisStatus === 'completed' && !preserveManual) {
      await syncProfileWithResumeData(req.user._id, parsed.extractedData, false);
    }
    await JobMatch.deleteMany({ candidateId: req.user._id });

    res.status(existing ? 200 : 201).json(
      new ApiResponse(
        existing ? 200 : 201,
        {
          resume: formatResumeResponse(resume),
          preservedManualCorrections: Boolean(preserveManual),
        },
        parsed.analysisStatus === 'scanned_pdf'
          ? 'PDF uploaded, but no selectable text was found (scanned/image PDF).'
          : 'Resume uploaded and analyzed successfully.'
      )
    );
  } catch (error) {
    if (req.file?.path) safeUnlink(req.file.path);
    next(error);
  }
};

/**
 * @desc    Get active resume and analysis results for logged-in candidate
 * @route   GET /api/resumes/my-resume
 * @access  Private (Candidate)
 */
const getMyResume = async (req, res, next) => {
  try {
    const resume = await Resume.findOne({ candidateId: req.user._id });

    res.status(200).json(
      new ApiResponse(
        200,
        { resume: resume ? formatResumeResponse(resume) : null },
        resume ? 'Resume fetched successfully' : 'No resume uploaded yet'
      )
    );
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Re-run parser on the candidate's stored PDF resume
 * @route   POST /api/resumes/analyze
 * @access  Private (Candidate)
 */
const reanalyzeResume = async (req, res, next) => {
  try {
    const resume = await Resume.findOne({ candidateId: req.user._id });
    if (!resume) {
      throw new ApiError(404, 'No active resume found. Please upload a PDF resume first.');
    }

    if (!fs.existsSync(resume.filePath)) {
      throw new ApiError(404, 'Stored PDF file is missing on server. Please re-upload your resume.');
    }

    const parsed = await parseResumePdf(resume.filePath);
    resume.extractedText = parsed.extractedText;
    resume.extractedData = parsed.extractedData;
    resume.analysisStatus = parsed.analysisStatus;
    resume.analysisMessage = parsed.analysisMessage;

    const applyToCorrected = req.body?.applyToCorrected === true;
    if (!resume.hasManualCorrections || applyToCorrected) {
      resume.correctedData = parsed.extractedData;
      if (applyToCorrected) {
        resume.hasManualCorrections = false;
      }
    }

    await resume.save();

    res.status(200).json(
      new ApiResponse(
        200,
        { resume: formatResumeResponse(resume) },
        'Resume re-analyzed successfully.'
      )
    );
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Save candidate's manually corrected resume data without overwriting raw extractedData
 * @route   PUT /api/resumes/correct
 * @access  Private (Candidate)
 */
const saveManualCorrections = async (req, res, next) => {
  try {
    const resume = await Resume.findOne({ candidateId: req.user._id });
    if (!resume) {
      throw new ApiError(404, 'Please upload a PDF resume before saving corrections.');
    }

    const {
      fullName,
      email,
      phone,
      skills,
      education,
      experience,
      projects,
      certifications,
      syncToProfile = true,
    } = req.body;

    const normalizedSkills = Array.isArray(skills)
      ? await normalizeSkillList(skills)
      : resume.correctedData?.skills || [];

    const updatedCorrectedData = {
      fullName:
        fullName !== undefined ? String(fullName).trim() : resume.correctedData?.fullName || '',
      email: email !== undefined ? String(email).trim() : resume.correctedData?.email || '',
      phone: phone !== undefined ? String(phone).trim() : resume.correctedData?.phone || '',
      skills: normalizedSkills,
      education:
        education !== undefined
          ? sanitizeEducation(education)
          : resume.correctedData?.education || [],
      experience:
        experience !== undefined
          ? sanitizeExperience(experience)
          : resume.correctedData?.experience || [],
      projects:
        projects !== undefined
          ? sanitizeProjects(projects)
          : resume.correctedData?.projects || [],
      certifications:
        certifications !== undefined
          ? sanitizeCertifications(certifications)
          : resume.correctedData?.certifications || [],
    };

    resume.correctedData = updatedCorrectedData;
    resume.hasManualCorrections = true;
    await resume.save();

    if (syncToProfile) {
      await syncProfileWithResumeData(req.user._id, updatedCorrectedData, true);
    }
    await JobMatch.deleteMany({ candidateId: req.user._id });

    res.status(200).json(
      new ApiResponse(
        200,
        { resume: formatResumeResponse(resume) },
        'Corrected resume details saved successfully.'
      )
    );
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Download or preview resume PDF securely (ownership verified)
 * @route   GET /api/resumes/:id/download
 * @access  Private (Owner Candidate or Admin; Recruiter applicant access added in Phase 9)
 */
const downloadResume = async (req, res, next) => {
  try {
    const resume = await Resume.findById(req.params.id);
    if (!resume) {
      throw new ApiError(404, 'Resume not found.');
    }

    const isOwner = resume.candidateId.toString() === req.user._id.toString();
    const isAdmin = req.user.role === 'admin';
    let isAuthorizedRecruiter = false;

    if (req.user.role === 'recruiter') {
      isAuthorizedRecruiter = Boolean(
        await Application.exists({
          recruiterId: req.user._id,
          candidateId: resume.candidateId,
        })
      );
    }

    if (!isOwner && !isAdmin && !isAuthorizedRecruiter) {
      throw new ApiError(403, 'You are not authorized to access this resume.');
    }

    if (!fs.existsSync(resume.filePath)) {
      throw new ApiError(404, 'Resume PDF file not found on storage.');
    }

    const disposition = req.query.download === 'true' ? 'attachment' : 'inline';
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `${disposition}; filename="${encodeURIComponent(resume.originalFileName)}"`
    );

    fs.createReadStream(resume.filePath).pipe(res);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete active resume (ownership verified)
 * @route   DELETE /api/resumes/:id
 * @access  Private (Candidate)
 */
const deleteResume = async (req, res, next) => {
  try {
    const resume = await Resume.findById(req.params.id);
    if (!resume) {
      throw new ApiError(404, 'Resume not found.');
    }

    if (resume.candidateId.toString() !== req.user._id.toString()) {
      throw new ApiError(403, 'You are not authorized to delete this resume.');
    }

    safeUnlink(resume.filePath);
    await Resume.deleteOne({ _id: resume._id });

    res.status(200).json(new ApiResponse(200, null, 'Resume deleted successfully.'));
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Evaluate candidate resume against a stored job or pasted external JD
 *          and return selection verdict, gaps, and learning roadmap
 * @route   POST /api/resumes/evaluate-fit
 * @access  Private (Candidate)
 */
const evaluateResumeFit = async (req, res, next) => {
  try {
    const { jobId, customJob } = req.body || {};

    let targetJob = null;
    if (jobId) {
      const dbJob = await Job.findById(jobId).lean();
      if (!dbJob) {
        throw new ApiError(404, 'Target job posting not found.');
      }
      targetJob = dbJob;
    } else if (customJob && typeof customJob === 'object') {
      const title = String(customJob.title || '').trim();
      const description = String(customJob.description || '').trim();
      if (!title || description.length < 20) {
        throw new ApiError(
          400,
          'Please provide a job title and a job description (at least 20 characters).'
        );
      }

      targetJob = {
        title,
        companyName: String(customJob.companyName || 'External Company').trim(),
        sourcePlatform: String(customJob.sourcePlatform || 'External').trim(),
        location: String(customJob.location || '').trim(),
        experience: String(customJob.experience || 'Not specified').trim(),
        externalUrl: String(customJob.externalUrl || '').trim(),
        requiredSkills: customJob.requiredSkills || [],
        description,
      };
    } else {
      throw new ApiError(
        400,
        'Provide either a jobId or customJob details to evaluate your resume.'
      );
    }

    const evaluation = await evaluateResumeForJob(req.user._id, targetJob, {
      name: req.user.name,
      email: req.user.email,
    });

    res.status(200).json(
      new ApiResponse(200, { evaluation }, 'Resume selection evaluation completed')
    );
  } catch (error) {
    next(error);
  }
};

module.exports = {
  uploadResume,
  getMyResume,
  reanalyzeResume,
  saveManualCorrections,
  downloadResume,
  deleteResume,
  evaluateResumeFit,
};
