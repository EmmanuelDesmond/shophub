const mongoose = require('mongoose');

const ticketReplySchema = new mongoose.Schema({
    senderName: { type: String, required: true },
    senderRole: { type: String, enum: ['CUSTOMER', 'VENDOR', 'ADMIN', 'GUEST'], default: 'CUSTOMER' },
    message: { type: String, required: true, maxlength: 2000 },
    createdAt: { type: Date, default: Date.now }
});

const supportTicketSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    },
    name: {
        type: String,
        required: true,
        trim: true
    },
    email: {
        type: String,
        required: true,
        trim: true,
        lowercase: true
    },
    subject: {
        type: String,
        required: true,
        trim: true,
        maxlength: 160
    },
    category: {
        type: String,
        enum: ['order', 'payment', 'delivery', 'returns', 'vendor', 'technical', 'general'],
        default: 'general'
    },
    priority: {
        type: String,
        enum: ['low', 'medium', 'high', 'urgent'],
        default: 'medium'
    },
    orderNumber: {
        type: String,
        trim: true
    },
    message: {
        type: String,
        required: true,
        maxlength: 2000
    },
    status: {
        type: String,
        enum: ['open', 'in_progress', 'resolved', 'closed'],
        default: 'open'
    },
    replies: [ticketReplySchema]
}, {
    timestamps: true
});

supportTicketSchema.index({ status: 1, createdAt: -1 });
supportTicketSchema.index({ user: 1, createdAt: -1 });

module.exports = mongoose.model('SupportTicket', supportTicketSchema);
