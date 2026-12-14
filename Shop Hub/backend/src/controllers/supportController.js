const SupportTicket = require('../models/SupportTicket');

const createTicket = async (req, res, next) => {
    try {
        const { name, email, subject, category, priority, orderNumber, message } = req.body;
        const resolvedName = req.user?.name || name;
        const resolvedEmail = req.user?.email || email;

        if (!resolvedName || !resolvedEmail || !subject || !message) {
            return res.status(400).json({
                success: false,
                message: 'Name, email, subject, and message are required'
            });
        }

        const ticket = await SupportTicket.create({
            user: req.user?._id,
            name: resolvedName,
            email: resolvedEmail,
            subject: subject.trim(),
            category: category || 'general',
            priority: priority || 'medium',
            orderNumber: orderNumber ? orderNumber.trim() : undefined,
            message: message.trim()
        });

        res.status(201).json({
            success: true,
            message: 'Support ticket submitted successfully',
            data: ticket
        });
    } catch (error) {
        next(error);
    }
};

const getMyTickets = async (req, res, next) => {
    try {
        const tickets = await SupportTicket.find({ user: req.user._id }).sort({ createdAt: -1 });
        res.json({ success: true, data: tickets });
    } catch (error) {
        next(error);
    }
};

const replyToTicket = async (req, res, next) => {
    try {
        const { message } = req.body;
        if (!message || !String(message).trim()) {
            return res.status(400).json({ success: false, message: 'Reply message is required' });
        }

        const ticket = await SupportTicket.findById(req.params.id);
        if (!ticket) {
            return res.status(404).json({ success: false, message: 'Ticket not found' });
        }

        const isOwner = ticket.user && ticket.user.toString() === req.user._id.toString();
        if (!isOwner && req.user.role !== 'ADMIN') {
            return res.status(403).json({ success: false, message: 'Not authorized to reply to this ticket' });
        }

        ticket.replies.push({
            senderName: req.user.name,
            senderRole: req.user.role,
            message: String(message).trim()
        });

        if (req.user.role === 'ADMIN' && ticket.status === 'open') {
            ticket.status = 'in_progress';
        }

        await ticket.save();

        res.json({ success: true, message: 'Reply added', data: ticket });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    createTicket,
    getMyTickets,
    replyToTicket
};
