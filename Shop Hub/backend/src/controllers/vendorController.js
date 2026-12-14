const Product = require('../models/Product');
const Order = require('../models/Order');
const Payout = require('../models/Payout');
const User = require('../models/User');
const StoreSettings = require('../models/StoreSettings');

const computeVendorFinancials = async (vendorId) => {
    const settings = await StoreSettings.getSettings();
    const commissionRate = settings.platformCommissionRate ?? 0.05;

    const orders = await Order.find({
        'items.vendor': vendorId,
        status: { $ne: 'cancelled' }
    })
        .populate('user', 'name email')
        .sort({ createdAt: -1 });

    let grossSales = 0;
    let totalUnitsSold = 0;
    orders.forEach((order) => {
        order.items.forEach((item) => {
            if (item.vendor && item.vendor.toString() === vendorId.toString()) {
                grossSales += item.total || 0;
                totalUnitsSold += item.quantity || 0;
            }
        });
    });

    const commissionAmount = Math.round(grossSales * commissionRate * 100) / 100;
    const netEarnings = Math.round((grossSales - commissionAmount) * 100) / 100;

    const payouts = await Payout.find({ vendor: vendorId }).sort({ createdAt: -1 });
    const paidOrPendingTotal = payouts
        .filter((p) => p.status !== 'rejected')
        .reduce((sum, p) => sum + (p.netAmount || 0), 0);

    const paidTotal = payouts
        .filter((p) => p.status === 'paid')
        .reduce((sum, p) => sum + (p.netAmount || 0), 0);

    const availableBalance = Math.max(0, Math.round((netEarnings - paidOrPendingTotal) * 100) / 100);

    return {
        commissionRate,
        orders,
        grossSales,
        totalUnitsSold,
        commissionAmount,
        netEarnings,
        paidTotal,
        availableBalance,
        payouts
    };
};

const getVendorOverview = async (req, res, next) => {
    try {
        const vendorId = req.user._id;
        const [products, financials] = await Promise.all([
            Product.find({ vendor: vendorId }).sort({ createdAt: -1 }),
            computeVendorFinancials(vendorId)
        ]);

        const lowStockCount = products.filter((p) => p.stock > 0 && p.stock <= 5).length;
        const outOfStockCount = products.filter((p) => p.stock === 0).length;
        const inventoryValue = products.reduce((sum, p) => sum + ((p.price || 0) * (p.stock || 0)), 0);

        res.json({
            success: true,
            data: {
                totalProducts: products.length,
                activeProducts: products.filter((p) => p.isActive).length,
                lowStockCount,
                outOfStockCount,
                inventoryValue,
                totalOrders: financials.orders.length,
                totalUnitsSold: financials.totalUnitsSold,
                grossSales: financials.grossSales,
                commissionRate: financials.commissionRate,
                commissionAmount: financials.commissionAmount,
                netEarnings: financials.netEarnings,
                paidTotal: financials.paidTotal,
                availableBalance: financials.availableBalance,
                recentOrders: financials.orders.slice(0, 8)
            }
        });
    } catch (error) {
        next(error);
    }
};

const getVendorOrders = async (req, res, next) => {
    try {
        const vendorId = req.user._id;
        const orders = await Order.find({ 'items.vendor': vendorId })
            .populate('user', 'name email')
            .sort({ createdAt: -1 })
            .limit(100);

        const formatted = orders.map((order) => {
            const vendorItems = order.items.filter(
                (item) => item.vendor && item.vendor.toString() === vendorId.toString()
            );
            const vendorSubtotal = vendorItems.reduce((sum, item) => sum + (item.total || 0), 0);
            return {
                _id: order._id,
                orderNumber: order.orderNumber,
                customer: order.user,
                status: order.status,
                paymentStatus: order.paymentStatus,
                paymentMethod: order.paymentMethod,
                trackingNumber: order.trackingNumber,
                shippingAddress: order.shippingAddress,
                items: vendorItems,
                vendorSubtotal,
                createdAt: order.createdAt
            };
        });

        res.json({ success: true, data: formatted });
    } catch (error) {
        next(error);
    }
};

const updateVendorOrderStatus = async (req, res, next) => {
    try {
        const { status, trackingNumber } = req.body;
        const allowed = ['confirmed', 'processing', 'shipped'];
        if (!allowed.includes(status)) {
            return res.status(400).json({ success: false, message: 'Vendors can only set status to confirmed, processing, or shipped' });
        }

        const order = await Order.findOne({ _id: req.params.id, 'items.vendor': req.user._id });
        if (!order) {
            return res.status(404).json({ success: false, message: 'Order not found for this vendor' });
        }

        await order.updateStatus(status, trackingNumber);
        res.json({ success: true, message: 'Order updated', data: order });
    } catch (error) {
        next(error);
    }
};

const getVendorPayouts = async (req, res, next) => {
    try {
        const financials = await computeVendorFinancials(req.user._id);
        res.json({
            success: true,
            data: {
                grossSales: financials.grossSales,
                commissionAmount: financials.commissionAmount,
                netEarnings: financials.netEarnings,
                paidTotal: financials.paidTotal,
                availableBalance: financials.availableBalance,
                payouts: financials.payouts
            }
        });
    } catch (error) {
        next(error);
    }
};

const requestVendorPayout = async (req, res, next) => {
    try {
        const { amount, notes } = req.body;
        const requestedAmount = Number(amount);
        if (!requestedAmount || requestedAmount < 500) {
            return res.status(400).json({ success: false, message: 'Minimum payout request is ₦500' });
        }

        const vendor = await User.findById(req.user._id);
        if (!vendor.bankName || !vendor.accountNumber || !vendor.accountName) {
            return res.status(400).json({
                success: false,
                message: 'Please save your bank payout details in Store Settings first.'
            });
        }

        const financials = await computeVendorFinancials(req.user._id);
        if (requestedAmount > financials.availableBalance) {
            return res.status(400).json({
                success: false,
                message: `Requested amount exceeds available balance (₦${financials.availableBalance.toLocaleString()})`
            });
        }

        const payout = await Payout.create({
            vendor: req.user._id,
            grossAmount: requestedAmount,
            commissionAmount: 0,
            netAmount: requestedAmount,
            bankName: vendor.bankName,
            accountNumber: vendor.accountNumber,
            accountName: vendor.accountName,
            notes
        });

        res.status(201).json({
            success: true,
            message: 'Payout request submitted',
            data: payout
        });
    } catch (error) {
        next(error);
    }
};

const getVendorReviews = async (req, res, next) => {
    try {
        const products = await Product.find({ vendor: req.user._id })
            .select('name image reviews rating reviewCount');

        const reviews = [];
        products.forEach((product) => {
            (product.reviews || []).forEach((review) => {
                reviews.push({
                    _id: review._id,
                    productId: product._id,
                    productName: product.name,
                    productImage: product.image,
                    userName: review.userName,
                    rating: review.rating,
                    title: review.title,
                    comment: review.comment,
                    verified: review.verified,
                    createdAt: review.createdAt
                });
            });
        });

        reviews.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
        res.json({ success: true, data: reviews });
    } catch (error) {
        next(error);
    }
};

const updateVendorBankDetails = async (req, res, next) => {
    try {
        const { bankName, accountNumber, accountName, phone } = req.body;
        if (!bankName || !accountNumber || !accountName) {
            return res.status(400).json({ success: false, message: 'Bank name, account number, and account name are required' });
        }

        const user = await User.findByIdAndUpdate(
            req.user._id,
            {
                bankName: bankName.trim(),
                accountNumber: accountNumber.trim(),
                accountName: accountName.trim(),
                ...(phone !== undefined && { phone: phone.trim() })
            },
            { new: true }
        );

        res.json({
            success: true,
            message: 'Bank & store details saved',
            data: {
                bankName: user.bankName,
                accountNumber: user.accountNumber,
                accountName: user.accountName,
                phone: user.phone
            }
        });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    getVendorOverview,
    getVendorOrders,
    updateVendorOrderStatus,
    getVendorPayouts,
    requestVendorPayout,
    getVendorReviews,
    updateVendorBankDetails
};
