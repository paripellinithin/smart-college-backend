const express = require('express');
const router = express.Router();
const { getEligibleJobs, getJobById } = require('../controllers/jobController');
const { protect, studentOnly } = require('../middleware/authMiddleware');

router.route('/').get(protect, studentOnly, getEligibleJobs);
router.route('/:id').get(protect, getJobById);

module.exports = router;
