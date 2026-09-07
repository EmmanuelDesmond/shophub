const { validationResult } = require('express-validator');
const { sendOrderConfirmationEmail, sendAdminOrderNotification, sendVendorOrderNotification, sendVendorLowStockNotification } = require('../utils/email');
const { createOrderFromPayload } = require('./orderController');

const initializePayment = async (req, res, next) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ success: false, message: 'Validation failed', errors: errors.array() });
        }

        const { amount, email } = req.body;
        const secretKey = process.env.PAYSTACK_SECRET_KEY;

        if (!secretKey) {
            return res.status(500).json({ success: false, message: 'Paystack secret key is not configured.' });
        }

        const response = await fetch('https://api.paystack.co/transaction/initialize', {
            method: 'POST',
            headers: {
                Authorization: `Bearer ${secretKey}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                email,
                amount,
                currency: 'NGN',
                metadata: {
                    userId: req.user._id.toString(),
                    transactionType: 'order_payment'
                }
            })
        });

        const data = await response.json();
        if (!data.status) {
            return res.status(400).json({ success: false, message: data.message || 'Failed to initialize payment.' });
        }

        res.json({ success: true, data: data.data });
    } catch (error) {
        next(error);
    }
};

const verifyPayment = async (req, res, next) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ success: false, message: 'Validation failed', errors: errors.array() });
        }

        const { reference, items, shippingAddress, billingAddress, notes } = req.body;
        const secretKey = process.env.PAYSTACK_SECRET_KEY;

        if (!secretKey) {
            return res.status(500).json({ success: false, message: 'Paystack secret key is not configured.' });
        }

        const verifyResponse = await fetch(`https://api.paystack.co/transaction/verify/${reference}`, {
            method: 'GET',
            headers: {
                Authorization: `Bearer ${secretKey}`,
                'Content-Type': 'application/json'
            }
        });

        const verifyData = await verifyResponse.json();
        if (!verifyData.status || verifyData.data.status !== 'success') {
            return res.status(400).json({ success: false, message: 'Payment verification failed.' });
        }

        const order = await createOrderFromPayload({
            req,
            items,
            shippingAddress,
            billingAddress,
            paymentMethod: 'paystack',
            paymentStatus: 'paid',
            paymentId: reference,
            notes
        });

        await order.populate('user', 'name email');
        await order.populate('items.vendor', 'name email');
        await order.populate('items.product', 'name price stock');

        await sendOrderConfirmationEmail({
            to: req.user.email,
            name: req.user.name,
            order
        });

        await sendAdminOrderNotification({ order, user: req.user });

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
            sendVendorOrderNotification({ order, vendor, items })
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
            sendVendorLowStockNotification({ vendor, products })
        ));

        res.status(201).json({ success: true, message: 'Payment verified and order created successfully.', data: order });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    initializePayment,
    verifyPayment
};
