const mongoose = require('mongoose');

const auditLogSchema = new mongoose.Schema({
    actor: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    },
    actorName: {
        type: String,
        required: true
    },
    actorEmail: {
        type: String
    },
    action: {
        type: String,
        required: true,
        trim: true
    },
    targetType: {
        type: String,
        enum: ['Order', 'Product', 'Category', 'User', 'Coupon', 'Payout', 'Return', 'Review', 'Ticket', 'Settings', 'System'],
        default: 'System'
    },
    targetId: {
        type: String
    },
    details: {
        type: String,
        maxlength: 500
    }
}, {
    timestamps: true
});

auditLogSchema.index({ createdAt: -1 });
auditLogSchema.index({ targetType: 1 });

module.exports = mongoose.model('AuditLog', auditLogSchema);
