const Order = require('../models/Order');
const Product = require('../models/Product');
const Coupon = require('../models/Coupon');
const StoreSettings = require('../models/StoreSettings');
const ReturnRequest = require('../models/ReturnRequest');
const { validationResult } = require('express-validator');
const {
    sendOrderConfirmationEmail,
    sendAdminOrderNotification,
    sendVendorOrderNotification,
    sendVendorLowStockNotification
} = require('../utils/email');

const safeNotify = async (fn) => {
    try {
        await fn();
    } catch (err) {
        console.warn('Email notification failed (non-fatal):', err.message);
    }
};

const calculateOrderPricing = async ({ items, shippingMethod = 'standard', couponCode }) => {
    const settings = await StoreSettings.getSettings();
    let subtotal = 0;
    const resolvedItems = [];

    for (const item of items) {
        const product = await Product.findById(item.productId).populate('vendor', 'name email');
        if (!product || !product.isActive) {
            const error = new Error(`Product ${item.productId} is unavailable`);
            error.statusCode = 400;
            throw error;
        }
        if (product.stock < item.quantity) {
            const error = new Error(`Insufficient stock for ${product.name} (${product.stock} left)`);
            error.statusCode = 400;
            throw error;
        }
        const total = Math.round(product.price * item.quantity * 100) / 100;
        subtotal += total;
        resolvedItems.push({ product, quantity: item.quantity, total });
    }

    let discountAmount = 0;
    let appliedCoupon = null;
    if (couponCode && String(couponCode).trim()) {
        const coupon = await Coupon.findOne({ code: String(couponCode).trim().toUpperCase() });
        if (!coupon) {
            const error = new Error('Invalid coupon code');
            error.statusCode = 400;
            throw error;
        }
        const check = coupon.calculateDiscount(subtotal);
        if (!check.valid) {
            const error = new Error(check.message);
            error.statusCode = 400;
            throw error;
        }
        discountAmount = check.discount;
        appliedCoupon = coupon;
    }

    const threshold = settings.freeShippingThreshold ?? 50000;
    const standardCost = settings.standardShippingCost ?? 2500;
    const expressCost = settings.expressShippingCost ?? 5000;
    const overnightCost = settings.overnightShippingCost ?? 10000;

    let shippingAmount = 0;
    if (shippingMethod === 'express') {
        shippingAmount = expressCost;
    } else if (shippingMethod === 'overnight') {
        shippingAmount = overnightCost;
    } else {
        shippingAmount = subtotal >= threshold ? 0 : standardCost;
    }

    const taxRate = settings.taxRate ?? 0.08;
    const taxableAmount = Math.max(0, subtotal - discountAmount);
    const taxAmount = Math.round(taxableAmount * taxRate * 100) / 100;
    const totalAmount = Math.round((taxableAmount + taxAmount + shippingAmount) * 100) / 100;

    return {
        resolvedItems,
        subtotal,
        discountAmount,
        taxAmount,
        shippingAmount,
        totalAmount,
        appliedCoupon,
        settings
    };
};

const createOrderFromPayload = async ({
    req,
    items,
    shippingAddress,
    billingAddress,
    paymentMethod,
    paymentStatus = 'pending',
    paymentId,
    shippingMethod = 'standard',
    couponCode,
    notes
}) => {
    const pricing = await calculateOrderPricing({ items, shippingMethod, couponCode });
    const orderItems = [];

    for (const { product, quantity, total } of pricing.resolvedItems) {
        orderItems.push({
            product: product._id,
            vendor: product.vendor?._id || product.vendor,
            productName: product.name,
            productImage: product.image || (product.images && product.images[0]) || '/placeholder-product.svg',
            quantity,
            price: product.price,
            total
        });

        product.stock -= quantity;
        product.soldCount += quantity;
        await product.save();
    }

    if (pricing.appliedCoupon) {
        pricing.appliedCoupon.usedCount += 1;
        await pricing.appliedCoupon.save();
    }

    const deliveryDays = shippingMethod === 'overnight' ? 1 : shippingMethod === 'express' ? 2 : 5;

    const order = await Order.create({
        user: req.user._id,
        items: orderItems,
        status: paymentStatus === 'paid' ? 'confirmed' : 'pending',
        subtotal: pricing.subtotal,
        taxAmount: pricing.taxAmount,
        shippingAmount: pricing.shippingAmount,
        discountAmount: pricing.discountAmount,
        totalAmount: pricing.totalAmount,
        shippingAddress: {
            ...shippingAddress,
            postcode: shippingAddress.postcode || '100001'
        },
        billingAddress: {
            ...(billingAddress || shippingAddress),
            postcode: (billingAddress || shippingAddress).postcode || '100001'
        },
        paymentMethod,
        paymentStatus,
        paymentId,
        couponCode: pricing.appliedCoupon ? pricing.appliedCoupon.code : undefined,
        notes,
        estimatedDelivery: new Date(Date.now() + deliveryDays * 24 * 60 * 60 * 1000)
    });

    await order.populate('items.product', 'name image images price stock');
    await order.populate('items.vendor', 'name email');
    await order.populate('user', 'name email');

    return order;
};

const dispatchOrderNotifications = async ({ order, user }) => {
    await safeNotify(() => sendOrderConfirmationEmail({
        to: user.email,
        name: user.name,
        order
    }));

    await safeNotify(() => sendAdminOrderNotification({ order, user }));

    const vendorsMap = order.items.reduce((acc, item) => {
        if (!item.vendor || !item.vendor.email) return acc;
        const vendorId = item.vendor._id.toString();
        if (!acc[vendorId]) {
            acc[vendorId] = { vendor: item.vendor, items: [] };
        }
        acc[vendorId].items.push(item);
        return acc;
    }, {});

    await Promise.all(Object.values(vendorsMap).map(({ vendor, items }) =>
        safeNotify(() => sendVendorOrderNotification({ order, vendor, items }))
    ));

    const lowStockMap = Object.values(vendorsMap).reduce((acc, { vendor, items }) => {
        const lowStockItems = items
            .filter(item => item.product?.stock !== undefined && item.product.stock <= 5)
            .map(item => ({ productName: item.product.name, stock: item.product.stock }));
        if (lowStockItems.length) {
            acc.push({ vendor, products: lowStockItems });
        }
        return acc;
    }, []);

    await Promise.all(lowStockMap.map(({ vendor, products }) =>
        safeNotify(() => sendVendorLowStockNotification({ vendor, products }))
    ));
};

// @desc    Create new order (Cash on Delivery / Bank Transfer / Direct)
// @route   POST /api/orders
// @access  Private
const createOrder = async (req, res, next) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({
                success: false,
                message: 'Validation failed',
                errors: errors.array()
            });
        }

        const {
            items,
            shippingAddress,
            billingAddress,
            paymentMethod,
            shippingMethod,
            couponCode,
            paymentReference,
            notes
        } = req.body;

        const settings = await StoreSettings.getSettings();
        if (paymentMethod === 'cash_on_delivery' && settings.enableCashOnDelivery === false) {
            return res.status(400).json({ success: false, message: 'Cash on Delivery is currently disabled.' });
        }
        if (paymentMethod === 'bank_transfer' && settings.enableBankTransfer === false) {
            return res.status(400).json({ success: false, message: 'Bank Transfer is currently disabled.' });
        }

        const order = await createOrderFromPayload({
            req,
            items,
            shippingAddress,
            billingAddress,
            paymentMethod,
            paymentStatus: 'pending',
            paymentId: paymentReference || (paymentMethod === 'bank_transfer' ? `BT-${Date.now()}` : `COD-${Date.now()}`),
            shippingMethod,
            couponCode,
            notes
        });

        await dispatchOrderNotifications({ order, user: req.user });

        res.status(201).json({
            success: true,
            message: 'Order placed successfully',
            data: order
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Get user orders
// @route   GET /api/orders
// @access  Private
const getUserOrders = async (req, res, next) => {
    try {
        const page = parseInt(req.query.page, 10) || 1;
        const limit = parseInt(req.query.limit, 10) || 20;

        const orders = await Order.find({ user: req.user._id })
            .populate('items.product', 'name image images price')
            .sort({ createdAt: -1 })
            .skip((page - 1) * limit)
            .limit(limit);

        const total = await Order.countDocuments({ user: req.user._id });

        res.json({
            success: true,
            data: orders,
            pagination: {
                page,
                limit,
                total,
                pages: Math.ceil(total / limit)
            }
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Get single order
// @route   GET /api/orders/:id
// @access  Private
const getOrder = async (req, res, next) => {
    try {
        const order = await Order.findById(req.params.id)
            .populate('items.product', 'name image images price category')
            .populate('user', 'name email');

        if (!order) {
            return res.status(404).json({
                success: false,
                message: 'Order not found'
            });
        }

        if (order.user._id.toString() !== req.user._id.toString() && req.user.role !== 'ADMIN') {
            return res.status(403).json({
                success: false,
                message: 'Not authorized to access this order'
            });
        }

        res.json({
            success: true,
            data: order
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Update order status
// @route   PUT /api/orders/:id/status
// @access  Private/Admin
const updateOrderStatus = async (req, res, next) => {
    try {
        const { status, trackingNumber } = req.body;
        const order = await Order.findById(req.params.id);

        if (!order) {
            return res.status(404).json({
                success: false,
                message: 'Order not found'
            });
        }

        await order.updateStatus(status, trackingNumber);

        res.json({
            success: true,
            message: 'Order status updated successfully',
            data: order
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Cancel order
// @route   PUT /api/orders/:id/cancel
// @access  Private
const cancelOrder = async (req, res, next) => {
    try {
        const order = await Order.findById(req.params.id);

        if (!order) {
            return res.status(404).json({
                success: false,
                message: 'Order not found'
            });
        }

        if (order.user.toString() !== req.user._id.toString() && req.user.role !== 'ADMIN') {
            return res.status(403).json({
                success: false,
                message: 'Not authorized to cancel this order'
            });
        }

        if (order.status !== 'pending' && order.status !== 'confirmed') {
            return res.status(400).json({
                success: false,
                message: 'Order cannot be cancelled at this stage'
            });
        }

        for (const item of order.items) {
            const product = await Product.findById(item.product);
            if (product) {
                product.stock += item.quantity;
                product.soldCount = Math.max(0, product.soldCount - item.quantity);
                await product.save();
            }
        }

        order.status = 'cancelled';
        await order.save();

        res.json({
            success: true,
            message: 'Order cancelled successfully',
            data: order
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Request return/refund for an order
// @route   POST /api/orders/:id/return
// @access  Private
const requestReturn = async (req, res, next) => {
    try {
        const { reason, details } = req.body;
        if (!reason || !String(reason).trim()) {
            return res.status(400).json({ success: false, message: 'Return reason is required' });
        }

        const order = await Order.findById(req.params.id);
        if (!order) {
            return res.status(404).json({ success: false, message: 'Order not found' });
        }

        if (order.user.toString() !== req.user._id.toString()) {
            return res.status(403).json({ success: false, message: 'Not authorized' });
        }

        if (!['delivered', 'shipped', 'confirmed'].includes(order.status)) {
            return res.status(400).json({ success: false, message: 'Return cannot be requested for this order status' });
        }

        const existing = await ReturnRequest.findOne({ order: order._id, status: { $in: ['requested', 'approved'] } });
        if (existing) {
            return res.status(400).json({ success: false, message: 'A return request already exists for this order' });
        }

        const returnReq = await ReturnRequest.create({
            order: order._id,
            user: req.user._id,
            reason: String(reason).trim(),
            details: details ? String(details).trim() : '',
            refundAmount: order.totalAmount
        });

        res.status(201).json({
            success: true,
            message: 'Return request submitted successfully',
            data: returnReq
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Get user's return requests
// @route   GET /api/orders/returns/my
// @access  Private
const getMyReturns = async (req, res, next) => {
    try {
        const returns = await ReturnRequest.find({ user: req.user._id })
            .populate('order', 'totalAmount status createdAt')
            .sort({ createdAt: -1 });
        res.json({ success: true, data: returns });
    } catch (error) {
        next(error);
    }
};

// @desc    Get all orders (Admin)
// @route   GET /api/orders/admin/all
// @access  Private/Admin
const getAllOrders = async (req, res, next) => {
    try {
        const page = parseInt(req.query.page, 10) || 1;
        const limit = parseInt(req.query.limit, 10) || 20;
        const status = req.query.status;

        const query = {};
        if (status) {
            query.status = status;
        }

        const orders = await Order.find(query)
            .populate('user', 'name email')
            .populate('items.product', 'name image images')
            .sort({ createdAt: -1 })
            .skip((page - 1) * limit)
            .limit(limit);

        const total = await Order.countDocuments(query);

        res.json({
            success: true,
            data: orders,
            pagination: {
                page,
                limit,
                total,
                pages: Math.ceil(total / limit)
            }
        });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    calculateOrderPricing,
    createOrder,
    createOrderFromPayload,
    dispatchOrderNotifications,
    getUserOrders,
    getOrder,
    updateOrderStatus,
    cancelOrder,
    requestReturn,
    getMyReturns,
    getAllOrders
};
