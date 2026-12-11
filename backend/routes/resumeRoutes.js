const express = require('express');
const {
  uploadResume,
  getMyResume,
  reanalyzeResume,
  saveManualCorrections,
  downloadResume,
  deleteResume,
  evaluateResumeFit,
} = require('../controllers/resumeController');
const { protect } = require('../middleware/authMiddleware');
const { authorizeRoles } = require('../middleware/roleMiddleware');
const { uploadResumePdf, verifyPdfSignature } = require('../middleware/uploadMiddleware');

const router = express.Router();

router.use(protect);

router.post(
  '/upload',
  authorizeRoles('candidate'),
  uploadResumePdf,
  verifyPdfSignature,
  uploadResume
);
router.get('/my-resume', authorizeRoles('candidate'), getMyResume);
router.post('/analyze', authorizeRoles('candidate'), reanalyzeResume);
router.post('/evaluate-fit', authorizeRoles('candidate'), evaluateResumeFit);
router.put('/correct', authorizeRoles('candidate'), saveManualCorrections);
router.get('/:id/download', downloadResume);
router.delete('/:id', authorizeRoles('candidate'), deleteResume);

module.exports = router;
