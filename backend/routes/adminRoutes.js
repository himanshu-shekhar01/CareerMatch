const express = require('express');
const { body } = require('express-validator');
const {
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
} = require('../controllers/adminController');
const { protect } = require('../middleware/authMiddleware');
const { authorizeRoles } = require('../middleware/roleMiddleware');
const { validateRequest } = require('../middleware/validateMiddleware');

const router = express.Router();

router.use(protect, authorizeRoles('admin'));

router.get('/dashboard', getAdminDashboard);
router.get('/users', listUsers);
router.patch(
  '/users/:id/status',
  [body('isActive').isBoolean().withMessage('isActive must be a boolean')],
  validateRequest,
  toggleUserActiveStatus
);

router.get('/jobs', listAllJobs);
router.patch(
  '/jobs/:id/status',
  [body('status').isIn(['Active', 'Closed']).withMessage('Status must be Active or Closed')],
  validateRequest,
  updateJobStatusAdmin
);
router.delete('/jobs/:id', deleteJobAdmin);

router.get('/applications', listAllApplications);

router.get('/skills', listSkills);
router.post(
  '/skills',
  [body('name').trim().notEmpty().withMessage('Skill name is required')],
  validateRequest,
  createSkill
);
router.put('/skills/:id', updateSkill);
router.delete('/skills/:id', deleteSkill);

router.get('/analytics', getAdminAnalytics);

module.exports = router;
