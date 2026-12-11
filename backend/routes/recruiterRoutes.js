const express = require('express');
const { body } = require('express-validator');
const {
  getRecruiterDashboard,
  getCompanyProfile,
  upsertCompanyProfile,
  uploadCompanyLogo,
  getRecruiterApplicants,
  updateApplicationStatus,
  searchCandidates,
  getRecruiterAnalytics,
} = require('../controllers/recruiterController');
const { protect } = require('../middleware/authMiddleware');
const { authorizeRoles } = require('../middleware/roleMiddleware');
const { validateRequest } = require('../middleware/validateMiddleware');
const { uploadProfileAvatar, verifyImageSignature } = require('../middleware/uploadMiddleware');
const { APPLICATION_STATUSES } = require('../models/Application');

const router = express.Router();

const companyValidation = [
  body('companyName')
    .trim()
    .notEmpty()
    .withMessage('Company name is required')
    .isLength({ max: 120 })
    .withMessage('Company name cannot exceed 120 characters'),
  body('industry')
    .optional()
    .trim()
    .isLength({ max: 100 })
    .withMessage('Industry cannot exceed 100 characters'),
  body('description')
    .optional()
    .trim()
    .isLength({ max: 3000 })
    .withMessage('Description cannot exceed 3000 characters'),
];

const updateStatusValidation = [
  body('status')
    .trim()
    .notEmpty()
    .withMessage('Status is required')
    .isIn(APPLICATION_STATUSES)
    .withMessage('Invalid application status'),
];

router.use(protect, authorizeRoles('recruiter'));

router.get('/dashboard', getRecruiterDashboard);
router.get('/company', getCompanyProfile);
router.put('/company', companyValidation, validateRequest, upsertCompanyProfile);
router.post('/company/logo', uploadProfileAvatar, verifyImageSignature, uploadCompanyLogo);
router.get('/applicants', getRecruiterApplicants);
router.get('/jobs/:jobId/applicants', getRecruiterApplicants);
router.patch('/applications/:id/status', updateStatusValidation, validateRequest, updateApplicationStatus);
router.get('/candidates', searchCandidates);
router.get('/analytics', getRecruiterAnalytics);

module.exports = router;
