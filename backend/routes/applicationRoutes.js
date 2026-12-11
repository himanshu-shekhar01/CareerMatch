const express = require('express');
const { body } = require('express-validator');
const {
  applyToJob,
  getMyApplications,
  getApplicationById,
  withdrawApplication,
} = require('../controllers/applicationController');
const { protect } = require('../middleware/authMiddleware');
const { authorizeRoles } = require('../middleware/roleMiddleware');
const { validateRequest } = require('../middleware/validateMiddleware');

const router = express.Router();

const applyValidation = [
  body('jobId').trim().notEmpty().withMessage('Job ID is required').isMongoId().withMessage('Invalid job ID'),
  body('coverNote')
    .optional()
    .trim()
    .isLength({ max: 2000 })
    .withMessage('Cover note cannot exceed 2000 characters'),
];

router.use(protect);

router.get('/my-applications', authorizeRoles('candidate'), getMyApplications);
router.post('/', authorizeRoles('candidate'), applyValidation, validateRequest, applyToJob);
router.get('/:id', authorizeRoles('candidate', 'recruiter', 'admin'), getApplicationById);
router.delete('/:id/withdraw', authorizeRoles('candidate'), withdrawApplication);
router.delete('/:id', authorizeRoles('candidate'), withdrawApplication);

module.exports = router;
