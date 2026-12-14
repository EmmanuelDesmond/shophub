const mongoose = require('mongoose');

const returnRequestSchema = new mongoose.Schema({
    order: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Order',
        required: true
    },
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    reason: {
        type: String,
        required: [true, 'Return reason is required'],
        trim: true,
        maxlength: 200
    },
    details: {
        type: String,
        trim: true,
        maxlength: 1000
    },
    refundAmount: {
        type: Number,
        required: true,
        min: 0
    },
    status: {
        type: String,
        enum: ['requested', 'approved', 'rejected', 'refunded'],
        default: 'requested'
    },
    adminNotes: {
        type: String,
        maxlength: 500
    },
    resolvedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    },
    resolvedAt: {
        type: Date
    }
}, {
    timestamps: true
});

returnRequestSchema.index({ order: 1 });
returnRequestSchema.index({ user: 1, createdAt: -1 });
returnRequestSchema.index({ status: 1 });

module.exports = mongoose.model('ReturnRequest', returnRequestSchema);
