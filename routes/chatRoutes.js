const express = require('express');
const router = express.Router();
const { generateChatResponse } = require('../controllers/chatController');
const { protect, studentOnly } = require('../middleware/authMiddleware');

router.route('/').post(protect, studentOnly, generateChatResponse);

module.exports = router;