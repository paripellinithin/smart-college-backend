const express = require('express');
const router = express.Router();
const { postJob, getPostedJobs, getApplicantsForJob, updateApplicationStatus, aiFilterApplicants, downloadShortlistedCSV, sendDeadlineReminder, getDashboardStats } = require('../controllers/tpoController');
const { protect, tpoOnly } = require('../middleware/authMiddleware');

router.route('/jobs').post(protect, tpoOnly, postJob).get(protect, tpoOnly, getPostedJobs);
router.route('/stats').get(protect, tpoOnly, getDashboardStats);
router.route('/jobs/:jobId/applicants').get(protect, tpoOnly, getApplicantsForJob);
router.route('/jobs/:jobId/ai-filter').post(protect, tpoOnly, aiFilterApplicants);
router.route('/jobs/:jobId/download-csv').get(protect, tpoOnly, downloadShortlistedCSV);
router.route('/jobs/:jobId/send-reminder').post(protect, tpoOnly, sendDeadlineReminder);
router.route('/applications/:appId/status').put(protect, tpoOnly, updateApplicationStatus);

module.exports = router;

