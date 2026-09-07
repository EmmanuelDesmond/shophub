const User = require('../models/User');
const Product = require('../models/Product');
const Order = require('../models/Order');
const Category = require('../models/Category');
const bcrypt = require('bcryptjs');

const publicAdminUser = (user) => ({
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    status: user.status || (user.isActive === false ? 'DISABLED' : 'ACTIVE'),
    createdAt: user.createdAt,
    lastLoginAt: user.lastLoginAt || user.lastLogin
});

const getOverview = async (req, res, next) => {
    try {
        const [customers, vendors, admins, products, orders, pendingOrders, recentOrders] = await Promise.all([
            User.countDocuments({ role: 'CUSTOMER' }),
            User.countDocuments({ role: 'VENDOR' }),
            User.countDocuments({ role: 'ADMIN' }),
            Product.countDocuments(),
            Order.countDocuments(),
            Order.countDocuments({ status: 'pending' }),
            Order.find().sort({ createdAt: -1 }).limit(8).populate('user', 'name email')
        ]);

        const sales = await Order.aggregate([
            { $match: { status: { $ne: 'cancelled' } } },
            { $group: { _id: null, total: { $sum: '$totalAmount' } } }
        ]);

        const totalSales = sales[0]?.total || 0;
        res.json({
            success: true,
            data: {
                customers,
                vendors,
                admins,
                products,
                orders,
                pendingOrders,
                pendingVendorApprovals: 0,
                pendingProductApprovals: 0,
                totalSales,
                revenue: totalSales,
                platformCommission: totalSales * 0.05,
                recentOrders
            }
        });
    } catch (error) {
        next(error);
    }
};

const listUsers = async (req, res, next) => {
    try {
        const role = ['CUSTOMER', 'VENDOR', 'ADMIN'].includes(req.query.role) ? req.query.role : undefined;
        const users = await User.find(role ? { role } : {}).sort({ createdAt: -1 }).limit(100);
        res.json({ success: true, data: users.map(publicAdminUser) });
    } catch (error) {
        next(error);
    }
};

const listOrders = async (req, res, next) => {
    try {
        const query = req.query.status ? { status: req.query.status } : {};
        const orders = await Order.find(query).populate('user', 'name email').sort({ createdAt: -1 }).limit(100);
        res.json({ success: true, data: orders });
    } catch (error) {
        next(error);
    }
};

const updateOrder = async (req, res, next) => {
    try {
        const { status, trackingNumber } = req.body;
        const allowedStatuses = ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled', 'refunded'];
        if (!allowedStatuses.includes(status)) return res.status(400).json({ success: false, message: 'Invalid order status' });
        const order = await Order.findById(req.params.id);
        if (!order) return res.status(404).json({ success: false, message: 'Order not found' });
        await order.updateStatus(status, trackingNumber);
        await order.populate('user', 'name email');
        res.json({ success: true, data: order });
    } catch (error) {
        next(error);
    }
};

const listProducts = async (req, res, next) => {
    try {
        const products = await Product.find().populate('vendor', 'name email').sort({ createdAt: -1 }).limit(100);
        res.json({ success: true, data: products });
    } catch (error) {
        next(error);
    }
};

const updateProductStatus = async (req, res, next) => {
    try {
        const product = await Product.findByIdAndUpdate(req.params.id, { isActive: Boolean(req.body.isActive) }, { new: true });
        if (!product) return res.status(404).json({ success: false, message: 'Product not found' });
        res.json({ success: true, data: product });
    } catch (error) {
        next(error);
    }
};

const listCategories = async (req, res, next) => {
    try {
        const categories = await Category.find().sort({ sortOrder: 1, name: 1 });
        res.json({ success: true, data: categories });
    } catch (error) {
        next(error);
    }
};

const getAnalytics = async (req, res, next) => {
    try {
        const [salesByMonth, orderStatus, topProducts] = await Promise.all([
            Order.aggregate([
                { $match: { status: { $ne: 'cancelled' } } },
                { $group: { _id: { $month: '$createdAt' }, sales: { $sum: '$totalAmount' }, orders: { $sum: 1 } } },
                { $sort: { '_id': 1 } }
            ]),
            Order.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }, { $sort: { count: -1 } }]),
            Product.find().sort({ soldCount: -1 }).limit(10).select('name soldCount price stock')
        ]);
        res.json({ success: true, data: { salesByMonth, orderStatus, topProducts } });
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
        res.json({ success: true, data: publicAdminUser(user) });
    } catch (error) {
        next(error);
    }
};

module.exports = { getOverview, listUsers, listAdminUsers, createAdminUser, updateUserStatus, listOrders, updateOrder, listProducts, updateProductStatus, listCategories, getAnalytics };
