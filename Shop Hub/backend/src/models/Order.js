const mongoose = require('mongoose');

const orderItemSchema = new mongoose.Schema({
    product: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Product',
        required: true
    },
    vendor: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    },
    productName: {
        type: String,
        required: true
    },
    productImage: {
        type: String,
        required: true
    },
    quantity: {
        type: Number,
        required: true,
        min: [1, 'Quantity must be at least 1']
    },
    price: {
        type: Number,
        required: true,
        min: [0, 'Price cannot be negative']
    },
    total: {
        type: Number,
        required: true,
        min: [0, 'Total cannot be negative']
    }
});

const addressSchema = new mongoose.Schema({
    type: {
        type: String,
        enum: ['home', 'office', 'other'],
        default: 'home'
    },
    street: {
        type: String,
        required: true
    },
    city: {
        type: String,
        required: true
    },
    state: {
        type: String,
        required: true
    },
    postcode: {
        type: String,
        required: true
    },
    country: {
        type: String,
        required: true
    }
});

const orderSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    items: [orderItemSchema],
    status: {
        type: String,
        enum: ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled', 'refunded'],
        default: 'pending'
    },
    totalAmount: {
        type: Number,
        required: true,
        min: [0, 'Total amount cannot be negative']
    },
    subtotal: {
        type: Number,
        required: true,
        min: [0, 'Subtotal cannot be negative']
    },
    taxAmount: {
        type: Number,
        default: 0,
        min: [0, 'Tax amount cannot be negative']
    },
    shippingAmount: {
        type: Number,
        default: 0,
        min: [0, 'Shipping amount cannot be negative']
    },
    discountAmount: {
        type: Number,
        default: 0,
        min: [0, 'Discount amount cannot be negative']
    },
    shippingAddress: addressSchema,
    billingAddress: addressSchema,
    paymentMethod: {
        type: String,
        enum: ['card', 'paypal', 'bank_transfer', 'cash_on_delivery', 'paystack'],
        required: true
    },
    paymentStatus: {
        type: String,
        enum: ['pending', 'paid', 'failed', 'refunded'],
        default: 'pending'
    },
    paymentId: {
        type: String
    },
    trackingNumber: {
        type: String
    },
    estimatedDelivery: {
        type: Date
    },
    deliveredAt: {
        type: Date
    },
    notes: {
        type: String,
        maxlength: [500, 'Notes cannot be more than 500 characters']
    },
    couponCode: {
        type: String
    }
}, {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
});

// Indexes
orderSchema.index({ user: 1, createdAt: -1 });
orderSchema.index({ status: 1 });
orderSchema.index({ createdAt: -1 });
orderSchema.index({ 'shippingAddress.postcode': 1 });

// Virtual for order number (formatted ID)
orderSchema.virtual('orderNumber').get(function() {
    return `ORD-${this._id.toString().slice(-8).toUpperCase()}`;
});

// Virtual for total items count
orderSchema.virtual('totalItems').get(function() {
    return this.items.reduce((total, item) => total + item.quantity, 0);
});

// Pre-save middleware to calculate totals
orderSchema.pre('save', function() {
    if (this.items && this.items.length > 0) {
        this.subtotal = this.items.reduce((total, item) => total + item.total, 0);
        this.totalAmount = this.subtotal + this.taxAmount + this.shippingAmount - this.discountAmount;
    }
});

// Static method to get user's orders
orderSchema.statics.getUserOrders = function(userId, page = 1, limit = 10) {
    return this.find({ user: userId })
        .populate('items.product', 'name images price')
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit);
};

// Static method to get orders by status
orderSchema.statics.getByStatus = function(status, page = 1, limit = 10) {
    return this.find({ status })
        .populate('user', 'name email')
        .populate('items.product', 'name images')
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit);
};

// Instance method to update status
orderSchema.methods.updateStatus = function(newStatus, trackingNumber = null) {
    this.status = newStatus;
    if (trackingNumber) {
        this.trackingNumber = trackingNumber;
    }
    if (newStatus === 'delivered') {
        this.deliveredAt = new Date();
    }
    return this.save();
};

module.exports = mongoose.model('Order', orderSchema);