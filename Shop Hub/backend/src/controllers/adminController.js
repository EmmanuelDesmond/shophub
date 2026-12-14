const User = require('../models/User');
const Product = require('../models/Product');
const Order = require('../models/Order');
const Category = require('../models/Category');
const Payout = require('../models/Payout');
const ReturnRequest = require('../models/ReturnRequest');
const SupportTicket = require('../models/SupportTicket');
const StoreSettings = require('../models/StoreSettings');
const AuditLog = require('../models/AuditLog');
const bcrypt = require('bcryptjs');

const recordAudit = async (req, { action, targetType = 'System', targetId, details }) => {
    try {
        await AuditLog.create({
            actor: req.user?._id,
            actorName: req.user?.name || 'Admin',
            actorEmail: req.user?.email,
            action,
            targetType,
            targetId: targetId ? String(targetId) : undefined,
            details
        });
    } catch (err) {
        console.warn('Audit log failed (non-fatal):', err.message);
    }
};

const publicAdminUser = (user) => ({
    id: user._id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role,
    status: user.status || (user.isActive === false ? 'DISABLED' : 'ACTIVE'),
    bankName: user.bankName,
    accountNumber: user.accountNumber,
    accountName: user.accountName,
    createdAt: user.createdAt,
    lastLoginAt: user.lastLoginAt || user.lastLogin
});

const getOverview = async (req, res, next) => {
    try {
        const settings = await StoreSettings.getSettings();
        const commissionRate = settings.platformCommissionRate ?? 0.05;

        const [
            customers,
            vendors,
            admins,
            products,
            activeProducts,
            lowStockProducts,
            orders,
            pendingOrders,
            paidOrders,
            openTickets,
            pendingReturns,
            pendingPayouts,
            recentOrders,
            salesAgg,
            monthlySales
        ] = await Promise.all([
            User.countDocuments({ role: 'CUSTOMER' }),
            User.countDocuments({ role: 'VENDOR' }),
            User.countDocuments({ role: 'ADMIN' }),
            Product.countDocuments(),
            Product.countDocuments({ isActive: true }),
            Product.find({ stock: { $lte: 5 } }).sort({ stock: 1 }).limit(8).select('name stock price category image seller'),
            Order.countDocuments(),
            Order.countDocuments({ status: 'pending' }),
            Order.countDocuments({ paymentStatus: 'paid' }),
            SupportTicket.countDocuments({ status: { $in: ['open', 'in_progress'] } }),
            ReturnRequest.countDocuments({ status: 'requested' }),
            Payout.countDocuments({ status: 'pending' }),
            Order.find().sort({ createdAt: -1 }).limit(8).populate('user', 'name email'),
            Order.aggregate([
                { $match: { status: { $ne: 'cancelled' } } },
                { $group: { _id: null, total: { $sum: '$totalAmount' }, paidTotal: { $sum: { $cond: [{ $eq: ['$paymentStatus', 'paid'] }, '$totalAmount', 0] } } } }
            ]),
            Order.aggregate([
                { $match: { status: { $ne: 'cancelled' } } },
                {
                    $group: {
                        _id: { year: { $year: '$createdAt' }, month: { $month: '$createdAt' } },
                        sales: { $sum: '$totalAmount' },
                        orders: { $sum: 1 }
                    }
                },
                { $sort: { '_id.year': 1, '_id.month': 1 } },
                { $limit: 12 }
            ])
        ]);

        const totalSales = salesAgg[0]?.total || 0;
        const paidRevenue = salesAgg[0]?.paidTotal || 0;

        res.json({
            success: true,
            data: {
                customers,
                vendors,
                admins,
                products,
                activeProducts,
                lowStockCount: lowStockProducts.length,
                lowStockProducts,
                orders,
                pendingOrders,
                paidOrders,
                openTickets,
                pendingReturns,
                pendingPayouts,
                totalSales,
                paidRevenue,
                revenue: totalSales,
                commissionRate,
                platformCommission: Math.round(totalSales * commissionRate * 100) / 100,
                recentOrders,
                monthlySales
            }
        });
    } catch (error) {
        next(error);
    }
};

const listUsers = async (req, res, next) => {
    try {
        const role = ['CUSTOMER', 'VENDOR', 'ADMIN'].includes(req.query.role) ? req.query.role : undefined;
        const users = await User.find(role ? { role } : {}).sort({ createdAt: -1 }).limit(200);

        const orderCounts = await Order.aggregate([
            { $group: { _id: '$user', orderCount: { $sum: 1 }, totalSpent: { $sum: '$totalAmount' } } }
        ]);
        const orderMap = new Map(orderCounts.map((o) => [String(o._id), o]));

        const productCounts = await Product.aggregate([
            { $match: { vendor: { $ne: null } } },
            { $group: { _id: '$vendor', productCount: { $sum: 1 } } }
        ]);
        const productMap = new Map(productCounts.map((p) => [String(p._id), p.productCount]));

        const enriched = users.map((u) => {
            const base = publicAdminUser(u);
            const stats = orderMap.get(String(u._id));
            return {
                ...base,
                ordersCount: stats?.orderCount || 0,
                totalSpent: stats?.totalSpent || 0,
                productsCount: productMap.get(String(u._id)) || 0
            };
        });

        res.json({ success: true, data: enriched });
    } catch (error) {
        next(error);
    }
};

const listOrders = async (req, res, next) => {
    try {
        const query = {};
        if (req.query.status) query.status = req.query.status;
        if (req.query.paymentStatus) query.paymentStatus = req.query.paymentStatus;
        const orders = await Order.find(query)
            .populate('user', 'name email phone')
            .populate('items.product', 'name image')
            .sort({ createdAt: -1 })
            .limit(200);
        res.json({ success: true, data: orders });
    } catch (error) {
        next(error);
    }
};

const updateOrder = async (req, res, next) => {
    try {
        const { status, paymentStatus, trackingNumber } = req.body;
        const allowedStatuses = ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled', 'refunded'];
        const allowedPaymentStatuses = ['pending', 'paid', 'failed', 'refunded'];

        const order = await Order.findById(req.params.id);
        if (!order) return res.status(404).json({ success: false, message: 'Order not found' });

        if (status) {
            if (!allowedStatuses.includes(status)) {
                return res.status(400).json({ success: false, message: 'Invalid order status' });
            }
            order.status = status;
            if (status === 'delivered' && !order.deliveredAt) {
                order.deliveredAt = new Date();
            }
        }
        if (paymentStatus) {
            if (!allowedPaymentStatuses.includes(paymentStatus)) {
                return res.status(400).json({ success: false, message: 'Invalid payment status' });
            }
            order.paymentStatus = paymentStatus;
        }
        if (trackingNumber !== undefined) {
            order.trackingNumber = trackingNumber;
        }

        await order.save();
        await order.populate('user', 'name email');
        await recordAudit(req, {
            action: 'Updated Order',
            targetType: 'Order',
            targetId: order._id,
            details: `Order ${order.orderNumber || order._id}: status=${order.status}, payment=${order.paymentStatus}${order.trackingNumber ? `, tracking=${order.trackingNumber}` : ''}`
        });
        res.json({ success: true, data: order });
    } catch (error) {
        next(error);
    }
};

const listProducts = async (req, res, next) => {
    try {
        const products = await Product.find().populate('vendor', 'name email').sort({ createdAt: -1 }).limit(200);
        res.json({ success: true, data: products });
    } catch (error) {
        next(error);
    }
};

const updateProductStatus = async (req, res, next) => {
    try {
        const product = await Product.findByIdAndUpdate(
            req.params.id,
            { isActive: Boolean(req.body.isActive) },
            { new: true }
        );
        if (!product) return res.status(404).json({ success: false, message: 'Product not found' });
        await recordAudit(req, {
            action: product.isActive ? 'Activated Product' : 'Hid Product',
            targetType: 'Product',
            targetId: product._id,
            details: product.name
        });
        res.json({ success: true, data: product });
    } catch (error) {
        next(error);
    }
};

const updateProductStockAdmin = async (req, res, next) => {
    try {
        const stock = parseInt(req.body.stock, 10);
        if (isNaN(stock) || stock < 0) {
            return res.status(400).json({ success: false, message: 'Stock must be a non-negative integer' });
        }
        const product = await Product.findByIdAndUpdate(req.params.id, { stock }, { new: true });
        if (!product) return res.status(404).json({ success: false, message: 'Product not found' });
        await recordAudit(req, {
            action: 'Updated Product Stock',
            targetType: 'Product',
            targetId: product._id,
            details: `${product.name}: stock set to ${stock}`
        });
        res.json({ success: true, data: product });
    } catch (error) {
        next(error);
    }
};

const listCategories = async (req, res, next) => {
    try {
        const categories = await Category.find().sort({ sortOrder: 1, name: 1 });
        const counts = await Product.aggregate([
            { $group: { _id: '$category', count: { $sum: 1 } } }
        ]);
        const countMap = new Map(counts.map((c) => [String(c._id || '').toLowerCase(), c.count]));
        const enriched = categories.map((cat) => ({
            ...cat.toObject(),
            productCount: countMap.get(String(cat.name || '').toLowerCase()) || cat.productCount || 0
        }));
        res.json({ success: true, data: enriched });
    } catch (error) {
        next(error);
    }
};

const getPayments = async (req, res, next) => {
    try {
        const orders = await Order.find()
            .populate('user', 'name email')
            .sort({ createdAt: -1 })
            .limit(200);

        const summary = orders.reduce((acc, order) => {
            acc.totalVolume += order.totalAmount || 0;
            if (order.paymentStatus === 'paid') acc.paidVolume += order.totalAmount || 0;
            if (order.paymentStatus === 'pending') acc.pendingVolume += order.totalAmount || 0;
            if (order.paymentStatus === 'refunded') acc.refundedVolume += order.totalAmount || 0;
            return acc;
        }, { totalVolume: 0, paidVolume: 0, pendingVolume: 0, refundedVolume: 0 });

        res.json({ success: true, data: { summary, transactions: orders } });
    } catch (error) {
        next(error);
    }
};

const getCommissions = async (req, res, next) => {
    try {
        const settings = await StoreSettings.getSettings();
        const rate = settings.platformCommissionRate ?? 0.05;
        const [vendors, orders, payouts] = await Promise.all([
            User.find({ role: 'VENDOR' }).select('name email bankName accountNumber accountName'),
            Order.find({ status: { $ne: 'cancelled' } }),
            Payout.find({ status: 'paid' })
        ]);

        const vendorMap = new Map();
        vendors.forEach((v) => {
            vendorMap.set(String(v._id), {
                vendorId: v._id,
                vendorName: v.name,
                vendorEmail: v.email,
                bankConfigured: Boolean(v.bankName && v.accountNumber),
                grossSales: 0,
                ordersCount: 0,
                commissionAmount: 0,
                netEarnings: 0,
                paidOut: 0
            });
        });

        orders.forEach((order) => {
            const touchedVendors = new Set();
            order.items.forEach((item) => {
                if (!item.vendor) return;
                const key = String(item.vendor);
                if (!vendorMap.has(key)) return;
                const entry = vendorMap.get(key);
                entry.grossSales += item.total || 0;
                touchedVendors.add(key);
            });
            touchedVendors.forEach((key) => {
                vendorMap.get(key).ordersCount += 1;
            });
        });

        payouts.forEach((p) => {
            const key = String(p.vendor);
            if (vendorMap.has(key)) {
                vendorMap.get(key).paidOut += p.netAmount || 0;
            }
        });

        const rows = Array.from(vendorMap.values()).map((entry) => {
            const commissionAmount = Math.round(entry.grossSales * rate * 100) / 100;
            const netEarnings = Math.round((entry.grossSales - commissionAmount) * 100) / 100;
            return {
                ...entry,
                commissionRate: rate,
                commissionAmount,
                netEarnings,
                balanceDue: Math.max(0, Math.round((netEarnings - entry.paidOut) * 100) / 100)
            };
        });

        res.json({ success: true, data: { commissionRate: rate, vendors: rows } });
    } catch (error) {
        next(error);
    }
};

const listPayouts = async (req, res, next) => {
    try {
        const payouts = await Payout.find()
            .populate('vendor', 'name email')
            .sort({ createdAt: -1 })
            .limit(100);
        res.json({ success: true, data: payouts });
    } catch (error) {
        next(error);
    }
};

const updatePayoutStatus = async (req, res, next) => {
    try {
        const { status, reference, notes } = req.body;
        if (!['pending', 'approved', 'paid', 'rejected'].includes(status)) {
            return res.status(400).json({ success: false, message: 'Invalid payout status' });
        }

        const payout = await Payout.findById(req.params.id);
        if (!payout) return res.status(404).json({ success: false, message: 'Payout request not found' });

        payout.status = status;
        if (reference !== undefined) payout.reference = reference;
        if (notes !== undefined) payout.notes = notes;
        payout.processedBy = req.user._id;
        payout.processedAt = new Date();
        await payout.save();

        await payout.populate('vendor', 'name email');
        res.json({ success: true, data: payout });
    } catch (error) {
        next(error);
    }
};

const listReturns = async (req, res, next) => {
    try {
        const returns = await ReturnRequest.find()
            .populate('user', 'name email')
            .populate('order', 'totalAmount status paymentStatus createdAt')
            .sort({ createdAt: -1 })
            .limit(100);
        res.json({ success: true, data: returns });
    } catch (error) {
        next(error);
    }
};

const updateReturnStatus = async (req, res, next) => {
    try {
        const { status, adminNotes } = req.body;
        if (!['requested', 'approved', 'rejected', 'refunded'].includes(status)) {
            return res.status(400).json({ success: false, message: 'Invalid return status' });
        }

        const returnReq = await ReturnRequest.findById(req.params.id);
        if (!returnReq) return res.status(404).json({ success: false, message: 'Return request not found' });

        returnReq.status = status;
        if (adminNotes !== undefined) returnReq.adminNotes = adminNotes;
        returnReq.resolvedBy = req.user._id;
        returnReq.resolvedAt = new Date();
        await returnReq.save();

        if (status === 'refunded') {
            const order = await Order.findById(returnReq.order);
            if (order) {
                order.status = 'refunded';
                order.paymentStatus = 'refunded';
                await order.save();
            }
        }

        await returnReq.populate('user', 'name email');
        await returnReq.populate('order', 'totalAmount status paymentStatus');
        res.json({ success: true, data: returnReq });
    } catch (error) {
        next(error);
    }
};

const listReviews = async (req, res, next) => {
    try {
        const products = await Product.find({ 'reviews.0': { $exists: true } })
            .select('name image category reviews rating');

        const allReviews = [];
        products.forEach((product) => {
            product.reviews.forEach((review) => {
                allReviews.push({
                    _id: review._id,
                    productId: product._id,
                    productName: product.name,
                    productImage: product.image,
                    category: product.category,
                    userName: review.userName,
                    rating: review.rating,
                    title: review.title,
                    comment: review.comment,
                    verified: review.verified,
                    createdAt: review.createdAt
                });
            });
        });

        allReviews.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
        res.json({ success: true, data: allReviews });
    } catch (error) {
        next(error);
    }
};

const deleteReview = async (req, res, next) => {
    try {
        const product = await Product.findById(req.params.productId);
        if (!product) return res.status(404).json({ success: false, message: 'Product not found' });

        product.reviews = product.reviews.filter((r) => r._id.toString() !== req.params.reviewId);
        if (product.reviews.length === 0) {
            product.rating = 0;
            product.reviewCount = 0;
        }
        await product.save();
        res.json({ success: true, message: 'Review deleted' });
    } catch (error) {
        next(error);
    }
};

const listSupportTickets = async (req, res, next) => {
    try {
        const query = req.query.status ? { status: req.query.status } : {};
        const tickets = await SupportTicket.find(query).sort({ createdAt: -1 }).limit(100);
        res.json({ success: true, data: tickets });
    } catch (error) {
        next(error);
    }
};

const updateSupportTicket = async (req, res, next) => {
    try {
        const { status, priority, replyMessage } = req.body;
        const ticket = await SupportTicket.findById(req.params.id);
        if (!ticket) return res.status(404).json({ success: false, message: 'Ticket not found' });

        if (status && ['open', 'in_progress', 'resolved', 'closed'].includes(status)) {
            ticket.status = status;
        }
        if (priority && ['low', 'medium', 'high', 'urgent'].includes(priority)) {
            ticket.priority = priority;
        }
        if (replyMessage && String(replyMessage).trim()) {
            ticket.replies.push({
                senderName: req.user.name,
                senderRole: 'ADMIN',
                message: String(replyMessage).trim()
            });
            if (ticket.status === 'open') ticket.status = 'in_progress';
        }

        await ticket.save();
        res.json({ success: true, data: ticket });
    } catch (error) {
        next(error);
    }
};

const getAdminSettings = async (req, res, next) => {
    try {
        const settings = await StoreSettings.getSettings();
        res.json({ success: true, data: settings });
    } catch (error) {
        next(error);
    }
};

const updateAdminSettings = async (req, res, next) => {
    try {
        const settings = await StoreSettings.getSettings();
        const allowedFields = [
            'storeName', 'tagline', 'supportEmail', 'supportPhone', 'address', 'currency',
            'taxRate', 'freeShippingThreshold', 'standardShippingCost', 'expressShippingCost',
            'overnightShippingCost', 'platformCommissionRate', 'allowVendorRegistration',
            'maintenanceMode', 'maintenanceMessage', 'announcementEnabled', 'announcementText',
            'enablePaystack', 'enableBankTransfer', 'enableCashOnDelivery', 'bankDetails'
        ];

        allowedFields.forEach((field) => {
            if (req.body[field] !== undefined) {
                settings[field] = req.body[field];
            }
        });

        await settings.save();
        await recordAudit(req, {
            action: 'Updated Store Settings',
            targetType: 'Settings',
            details: `maintenanceMode=${settings.maintenanceMode}, commission=${settings.platformCommissionRate}`
        });
        res.json({ success: true, message: 'Store settings updated', data: settings });
    } catch (error) {
        next(error);
    }
};

const toggleMaintenanceMode = async (req, res, next) => {
    try {
        const settings = await StoreSettings.getSettings();
        settings.maintenanceMode = req.body.maintenanceMode !== undefined
            ? Boolean(req.body.maintenanceMode)
            : !settings.maintenanceMode;
        if (req.body.maintenanceMessage !== undefined) {
            settings.maintenanceMessage = String(req.body.maintenanceMessage).trim() || settings.maintenanceMessage;
        }
        await settings.save();
        await recordAudit(req, {
            action: settings.maintenanceMode ? 'Enabled Maintenance Mode' : 'Disabled Maintenance Mode',
            targetType: 'Settings',
            details: settings.maintenanceMessage
        });
        res.json({
            success: true,
            message: settings.maintenanceMode ? 'Maintenance mode is now ON' : 'Maintenance mode is now OFF',
            data: settings
        });
    } catch (error) {
        next(error);
    }
};

const getDeliveryOverview = async (req, res, next) => {
    try {
        const [settings, shipments] = await Promise.all([
            StoreSettings.getSettings(),
            Order.find({ status: { $in: ['confirmed', 'processing', 'shipped', 'delivered'] } })
                .populate('user', 'name email phone')
                .sort({ updatedAt: -1 })
                .limit(100)
        ]);
        res.json({
            success: true,
            data: {
                shippingConfig: {
                    freeShippingThreshold: settings.freeShippingThreshold,
                    standardShippingCost: settings.standardShippingCost,
                    expressShippingCost: settings.expressShippingCost,
                    overnightShippingCost: settings.overnightShippingCost
                },
                shipments
            }
        });
    } catch (error) {
        next(error);
    }
};

const listAuditLogs = async (req, res, next) => {
    try {
        const query = req.query.targetType ? { targetType: req.query.targetType } : {};
        const logs = await AuditLog.find(query).sort({ createdAt: -1 }).limit(150);
        res.json({ success: true, data: logs });
    } catch (error) {
        next(error);
    }
};

const getUserDetails = async (req, res, next) => {
    try {
        const user = await User.findById(req.params.id);
        if (!user) return res.status(404).json({ success: false, message: 'User not found' });

        const [orders, vendorProducts] = await Promise.all([
            Order.find({ user: user._id }).sort({ createdAt: -1 }).limit(20),
            user.role === 'VENDOR' ? Product.find({ vendor: user._id }).sort({ createdAt: -1 }).limit(30) : []
        ]);

        res.json({
            success: true,
            data: {
                user: publicAdminUser(user),
                phone: user.phone,
                addresses: user.addresses || [],
                bankDetails: user.role === 'VENDOR' ? {
                    bankName: user.bankName,
                    accountName: user.accountName,
                    accountNumber: user.accountNumber
                } : null,
                orders,
                vendorProducts
            }
        });
    } catch (error) {
        next(error);
    }
};

const getAnalytics = async (req, res, next) => {
    try {
        const [salesByMonth, orderStatus, paymentMethods, categoryBreakdown, topProducts, lowStockProducts] = await Promise.all([
            Order.aggregate([
                { $match: { status: { $ne: 'cancelled' } } },
                {
                    $group: {
                        _id: { year: { $year: '$createdAt' }, month: { $month: '$createdAt' } },
                        sales: { $sum: '$totalAmount' },
                        orders: { $sum: 1 }
                    }
                },
                { $sort: { '_id.year': 1, '_id.month': 1 } }
            ]),
            Order.aggregate([{ $group: { _id: '$status', count: { $sum: 1 }, revenue: { $sum: '$totalAmount' } } }, { $sort: { count: -1 } }]),
            Order.aggregate([{ $group: { _id: '$paymentMethod', count: { $sum: 1 }, volume: { $sum: '$totalAmount' } } }, { $sort: { volume: -1 } }]),
            Product.aggregate([{ $group: { _id: '$category', count: { $sum: 1 }, sold: { $sum: '$soldCount' } } }, { $sort: { sold: -1 } }]),
            Product.find().sort({ soldCount: -1 }).limit(10).select('name category soldCount price stock rating'),
            Product.find({ stock: { $lte: 5 } }).sort({ stock: 1 }).limit(10).select('name category stock price seller')
        ]);

        res.json({
            success: true,
            data: { salesByMonth, orderStatus, paymentMethods, categoryBreakdown, topProducts, lowStockProducts }
        });
    } catch (error) {
        next(error);
    }
};

const listAdminUsers = async (req, res, next) => {
    try {
        const users = await User.find({ role: 'ADMIN' }).sort({ createdAt: -1 });
        res.json({ success: true, data: users.map(publicAdminUser) });
    } catch (error) {
        next(error);
    }
};

const createAdminUser = async (req, res, next) => {
    try {
        const { name, email, password } = req.body;
        if (!name || !email || !password || password.length < 12) {
            return res.status(400).json({ success: false, message: 'Name, email, and a password of at least 12 characters are required' });
        }
        const normalizedEmail = email.trim().toLowerCase();
        if (await User.findOne({ email: normalizedEmail })) {
            return res.status(400).json({ success: false, message: 'An account already exists with this email' });
        }
        const passwordHash = await bcrypt.hash(password, 12);
        const user = await User.create({ name, email: normalizedEmail, passwordHash, password: passwordHash, role: 'ADMIN', status: 'ACTIVE' });
        await recordAudit(req, {
            action: 'Created Admin User',
            targetType: 'User',
            targetId: user._id,
            details: `${user.name} (${user.email})`
        });
        res.status(201).json({ success: true, data: publicAdminUser(user) });
    } catch (error) {
        next(error);
    }
};

const updateUserStatus = async (req, res, next) => {
    try {
        const { status } = req.body;
        if (!['ACTIVE', 'SUSPENDED', 'DISABLED'].includes(status)) {
            return res.status(400).json({ success: false, message: 'Invalid account status' });
        }
        if (req.params.id === req.user._id.toString() && status !== 'ACTIVE') {
            return res.status(400).json({ success: false, message: 'You cannot disable your own admin account' });
        }
        const user = await User.findByIdAndUpdate(req.params.id, {
            status,
            isActive: status === 'ACTIVE'
        }, { new: true, runValidators: true });
        if (!user) return res.status(404).json({ success: false, message: 'User not found' });
        await recordAudit(req, {
            action: `Changed User Status to ${status}`,
            targetType: 'User',
            targetId: user._id,
            details: `${user.name} (${user.email})`
        });
        res.json({ success: true, data: publicAdminUser(user) });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    getOverview,
    listUsers,
    listAdminUsers,
    createAdminUser,
    updateUserStatus,
    listOrders,
    updateOrder,
    listProducts,
    updateProductStatus,
    updateProductStockAdmin,
    listCategories,
    getPayments,
    getCommissions,
    listPayouts,
    updatePayoutStatus,
    listReturns,
    updateReturnStatus,
    listReviews,
    deleteReview,
    listSupportTickets,
    updateSupportTicket,
    getAdminSettings,
    updateAdminSettings,
    toggleMaintenanceMode,
    getDeliveryOverview,
    listAuditLogs,
    getUserDetails,
    getAnalytics
};
