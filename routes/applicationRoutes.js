const express = require('express');
const router = express.Router();
const multer = require('multer');
const { applyToJob, getApplicationStatus, uploadResume, saveResumeUrl } = require('../controllers/applicationController');
const { protect, studentOnly } = require('../middleware/authMiddleware');

const storage = multer.memoryStorage();
const upload = multer({ storage });

router.post('/apply', protect, studentOnly, applyToJob);
router.get('/status', protect, studentOnly, getApplicationStatus);
router.post('/upload-resume', protect, studentOnly, upload.single('resume'), uploadResume);
router.post('/save-resume-url', protect, studentOnly, saveResumeUrl);

module.exports = router;