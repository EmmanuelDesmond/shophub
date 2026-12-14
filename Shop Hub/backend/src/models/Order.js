const { createModel } = require('../db/documentModel');

module.exports = createModel({
    collection: 'orders',
    defaults: {
        items: [],
        status: 'pending',
        taxAmount: 0,
        shippingAmount: 0,
        discountAmount: 0,
        paymentStatus: 'pending'
    },
    subdocumentArrays: ['items'],
    relations: {
        user: 'users',
        'items.product': 'products',
        'items.vendor': 'users'
    },
    beforeSave(order) {
        if (order.items.length > 0) {
            order.subtotal = order.items.reduce((total, item) => total + Number(item.total || 0), 0);
            order.totalAmount = order.subtotal + Number(order.taxAmount || 0) +
                Number(order.shippingAmount || 0) - Number(order.discountAmount || 0);
        }
        if (order.status === 'delivered' && !order.deliveredAt) order.deliveredAt = new Date();
    },
    virtuals(order) {
        return {
            orderNumber: `ORD-${String(order._id).slice(-8).toUpperCase()}`,
            totalItems: (order.items || []).reduce((total, item) => total + Number(item.quantity || 0), 0)
        };
    },
    methods: {
        updateStatus(newStatus, trackingNumber = null) {
            this.status = newStatus;
            if (trackingNumber) this.trackingNumber = trackingNumber;
            if (newStatus === 'delivered') this.deliveredAt = new Date();
            return this.save();
        }
    },
    statics: {
        getUserOrders(userId, page = 1, limit = 10) {
            return this.find({ user: userId })
                .populate('items.product', 'name images price')
                .sort({ createdAt: -1 })
                .skip((page - 1) * limit)
                .limit(limit);
        },
        getByStatus(status, page = 1, limit = 10) {
            return this.find({ status })
                .populate('user', 'name email')
                .populate('items.product', 'name images')
                .sort({ createdAt: -1 })
                .skip((page - 1) * limit)
                .limit(limit);
        }
    }
});
