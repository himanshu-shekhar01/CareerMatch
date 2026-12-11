const express = require('express');
const { body } = require('express-validator');
const {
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
} = require('../controllers/jobController');
const { protect, optionalProtect } = require('../middleware/authMiddleware');
const { authorizeRoles } = require('../middleware/roleMiddleware');
const { validateRequest } = require('../middleware/validateMiddleware');

const router = express.Router();

const createJobValidation = [
  body('title')
    .trim()
    .notEmpty()
    .withMessage('Job title is required')
    .isLength({ min: 2, max: 120 })
    .withMessage('Job title must be between 2 and 120 characters'),
  body('companyName').optional().trim(),
  body('description')
    .trim()
    .notEmpty()
    .withMessage('Job description is required')
    .isLength({ min: 20 })
    .withMessage('Job description must be at least 20 characters'),
  body('location').trim().notEmpty().withMessage('Job location is required'),
  body('employmentType')
    .optional()
    .isIn(['Full-time', 'Part-time', 'Internship', 'Contract', 'Remote'])
    .withMessage('Invalid employment type'),
  body('applicationDeadline')
    .notEmpty()
    .withMessage('Application deadline is required'),
];

const updateJobValidation = [
  body('title')
    .optional()
    .trim()
    .isLength({ min: 2, max: 120 })
    .withMessage('Job title must be between 2 and 120 characters'),
  body('description')
    .optional()
    .trim()
    .isLength({ min: 20 })
    .withMessage('Job description must be at least 20 characters'),
  body('employmentType')
    .optional()
    .isIn(['Full-time', 'Part-time', 'Internship', 'Contract', 'Remote'])
    .withMessage('Invalid employment type'),
  body('status').optional().isIn(['Active', 'Closed']).withMessage('Invalid job status'),
];

// Specific routes MUST precede /:id
router.get('/external/sources', getExternalSources);
router.post('/external/sync', protect, syncExternalPlatformJobs);
router.get('/recommended', protect, authorizeRoles('candidate'), getRecommendedJobs);
router.get('/saved', protect, authorizeRoles('candidate'), getSavedJobs);
router.get('/my-jobs', protect, authorizeRoles('recruiter'), getMyRecruiterJobs);

router.get('/', optionalProtect, getJobs);
router.get('/:id', optionalProtect, getJobById);
router.post('/', protect, authorizeRoles('recruiter'), createJobValidation, validateRequest, createJob);
router.put('/:id', protect, authorizeRoles('recruiter'), updateJobValidation, validateRequest, updateJob);
router.delete('/:id', protect, authorizeRoles('recruiter', 'admin'), deleteJob);
router.post('/:id/save', protect, authorizeRoles('candidate'), toggleSaveJob);

module.exports = router;
