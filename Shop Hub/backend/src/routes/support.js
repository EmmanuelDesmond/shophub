const express = require('express');
const { protect, optionalAuth } = require('../middleware/auth');
const { createTicket, getMyTickets, replyToTicket } = require('../controllers/supportController');

const router = express.Router();

router.post('/', optionalAuth, createTicket);
router.get('/my', protect, getMyTickets);
router.post('/:id/reply', protect, replyToTicket);

module.exports = router;
