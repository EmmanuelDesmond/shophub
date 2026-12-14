const express = require('express');
const { optionalAuth } = require('../middleware/auth');
const { chatWithAssistant } = require('../controllers/assistantController');

const router = express.Router();

router.post('/chat', optionalAuth, chatWithAssistant);

module.exports = router;
