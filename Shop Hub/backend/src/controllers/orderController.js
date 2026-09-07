const Order = require('../models/Order');
const Product = require('../models/Product');
const { validationResult } = require('express-validator');
const { sendVendorLowStockNotification } = require('../utils/email');

const createOrderFromPayload = async ({
    req,
    items,
    shippingAddress,
    billingAddress,
    paymentMethod,
    paymentStatus = 'pending',
    paymentId,
    notes
}) => {
    let subtotal = 0;
    const orderItems = [];

    for (const item of items) {
        const product = await Product.findById(item.productId).populate('vendor', 'name email');
        if (!product) {
            const error = new Error(`Product ${item.productId} not found`);
            error.statusCode = 400;
            throw error;
        }

        if (product.stock < item.quantity) {
            const error = new Error(`Insufficient stock for ${product.name}`);
            error.statusCode = 400;
            throw error;
        }

        const total = product.price * item.quantity;
        subtotal += total;

        orderItems.push({
            product: product._id,
            vendor: product.vendor,
            productName: product.name,
            productImage: product.images[0],
            quantity: item.quantity,
            price: product.price,
            total
        });

        product.stock -= item.quantity;
        product.soldCount += item.quantity;
        await product.save();
    }

    const taxAmount = subtotal * 0.1;
    const shippingAmount = subtotal > 100 ? 0 : 10;
    const totalAmount = subtotal + taxAmount + shippingAmount;

    const order = await Order.create({
        user: req.user._id,
        items: orderItems,
        subtotal,
        taxAmount,
        shippingAmount,
        totalAmount,
        shippingAddress,
        billingAddress: billingAddress || shippingAddress,
        paymentMethod,
        paymentStatus,
        paymentId,
        notes,
        estimatedDelivery: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
    });

    await order.populate('items.product', 'name images');

    return order;
};

// @desc    Create new order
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
            notes
        } = req.body;

        const order = await createOrderFromPayload({
            req,
            items,
            shippingAddress,
            billingAddress,
            paymentMethod,
            notes
        });

        await order.populate('items.vendor', 'name email');
        await order.populate('items.product', 'name price stock');

        const lowStockMap = order.items.reduce((acc, item) => {
            if (!item.vendor || !item.vendor.email || !item.product) return acc;
            if (item.product.stock <= 5) {
                const vendorId = item.vendor._id.toString();
                if (!acc[vendorId]) {
                    acc[vendorId] = { vendor: item.vendor, products: [] };
                }
                acc[vendorId].products.push({ productName: item.product.name, stock: item.product.stock });
            }
            return acc;
        }, {});

        await Promise.all(Object.values(lowStockMap).map(({ vendor, products }) =>
            sendVendorLowStockNotification({ vendor, products })
        ));

        res.status(201).json({
            success: true,
            message: 'Order created successfully',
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
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;

        const orders = await Order.find({ user: req.user._id })
            .populate('items.product', 'name images price')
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
            .populate('items.product', 'name images price category')
            .populate('user', 'name email');

        if (!order) {
            return res.status(404).json({
                success: false,
                message: 'Order not found'
            });
        }

        // Check if user owns this order or is admin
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

        // Update status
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

        if (order.user.toString() !== req.user._id.toString()) {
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

        // Restore stock
        for (const item of order.items) {
            const product = await Product.findById(item.product);
            if (product) {
                product.stock += item.quantity;
                product.soldCount -= item.quantity;
                await product.save();
            }
        }

        order.status = 'cancelled';
        await order.save();

        res.json({
            success: true,
            message: 'Order cancelled successfully'
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Get all orders (Admin)
// @route   GET /api/orders/admin/all
// @access  Private/Admin
const getAllOrders = async (req, res, next) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 20;
        const status = req.query.status;

        let query = {};
        if (status) {
            query.status = status;
        }

        const orders = await Order.find(query)
            .populate('user', 'name email')
            .populate('items.product', 'name images')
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
    createOrder,
    createOrderFromPayload,
    getUserOrders,
    getOrder,
    updateOrderStatus,
    cancelOrder,
    getAllOrders
};