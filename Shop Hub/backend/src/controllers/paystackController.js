const crypto = require('crypto');
const { validationResult } = require('express-validator');
const Order = require('../models/Order');
const StoreSettings = require('../models/StoreSettings');
const {
    calculateOrderPricing,
    createOrderFromPayload,
    dispatchOrderNotifications
} = require('./orderController');

const getPaymentConfig = async (req, res, next) => {
    try {
        const settings = await StoreSettings.getSettings();
        const secretKey = process.env.PAYSTACK_SECRET_KEY;
        const publicKey = process.env.PAYSTACK_PUBLIC_KEY || process.env.VITE_PAYSTACK_PUBLIC_KEY || '';

        res.json({
            success: true,
            data: {
                paystackEnabled: Boolean(settings.enablePaystack && secretKey),
                paystackConfigured: Boolean(secretKey),
                paystackPublicKey: publicKey,
                bankTransferEnabled: settings.enableBankTransfer !== false,
                cashOnDeliveryEnabled: settings.enableCashOnDelivery !== false,
                bankDetails: settings.bankDetails,
                pricing: {
                    taxRate: settings.taxRate ?? 0.08,
                    freeShippingThreshold: settings.freeShippingThreshold ?? 50000,
                    standardShippingCost: settings.standardShippingCost ?? 2500,
                    expressShippingCost: settings.expressShippingCost ?? 5000,
                    overnightShippingCost: settings.overnightShippingCost ?? 10000
                }
            }
        });
    } catch (error) {
        next(error);
    }
};

const initializePayment = async (req, res, next) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ success: false, message: 'Validation failed', errors: errors.array() });
        }

        const { amount, email, items, shippingMethod, couponCode } = req.body;
        const secretKey = process.env.PAYSTACK_SECRET_KEY;

        if (!secretKey) {
            return res.status(400).json({
                success: false,
                message: 'Paystack secret key is not configured on the server. Please use Bank Transfer or Cash on Delivery, or add PAYSTACK_SECRET_KEY to backend .env.'
            });
        }

        let amountInKobo = amount;
        if (Array.isArray(items) && items.length > 0) {
            const pricing = await calculateOrderPricing({ items, shippingMethod, couponCode });
            amountInKobo = Math.round(pricing.totalAmount * 100);
        }

        if (!amountInKobo || amountInKobo < 100) {
            return res.status(400).json({ success: false, message: 'Order amount must be at least ₦1.00' });
        }

        const response = await fetch('https://api.paystack.co/transaction/initialize', {
            method: 'POST',
            headers: {
                Authorization: `Bearer ${secretKey}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                email,
                amount: amountInKobo,
                currency: 'NGN',
                metadata: {
                    userId: req.user._id.toString(),
                    transactionType: 'order_payment',
                    couponCode: couponCode || undefined,
                    shippingMethod: shippingMethod || 'standard'
                }
            })
        });

        const data = await response.json();
        if (!data.status) {
            return res.status(400).json({ success: false, message: data.message || 'Failed to initialize payment.' });
        }

        res.json({
            success: true,
            data: {
                ...data.data,
                amount: amountInKobo
            }
        });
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

        const {
            reference,
            items,
            shippingAddress,
            billingAddress,
            shippingMethod,
            couponCode,
            notes
        } = req.body;

        // Idempotency guard against duplicate verifications
        const existingOrder = await Order.findOne({ paymentId: reference })
            .populate('items.product', 'name image images price')
            .populate('user', 'name email');

        if (existingOrder) {
            return res.status(200).json({
                success: true,
                message: 'Payment already verified.',
                data: existingOrder
            });
        }

        const secretKey = process.env.PAYSTACK_SECRET_KEY;
        if (!secretKey) {
            return res.status(400).json({ success: false, message: 'Paystack secret key is not configured.' });
        }

        const verifyResponse = await fetch(`https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`, {
            method: 'GET',
            headers: {
                Authorization: `Bearer ${secretKey}`,
                'Content-Type': 'application/json'
            }
        });

        const verifyData = await verifyResponse.json();
        if (!verifyData.status || verifyData.data?.status !== 'success') {
            return res.status(400).json({ success: false, message: verifyData.message || 'Payment verification failed.' });
        }

        const expectedPricing = await calculateOrderPricing({ items, shippingMethod, couponCode });
        const expectedKobo = Math.round(expectedPricing.totalAmount * 100);
        const paidKobo = Number(verifyData.data.amount || 0);

        if (paidKobo + 100 < expectedKobo) {
            return res.status(400).json({
                success: false,
                message: 'Paid amount does not match the order total.'
            });
        }

        const order = await createOrderFromPayload({
            req,
            items,
            shippingAddress,
            billingAddress,
            paymentMethod: 'paystack',
            paymentStatus: 'paid',
            paymentId: reference,
            shippingMethod,
            couponCode,
            notes
        });

        await dispatchOrderNotifications({ order, user: req.user });

        res.status(201).json({
            success: true,
            message: 'Payment verified and order created successfully.',
            data: order
        });
    } catch (error) {
        next(error);
    }
};

const handleWebhook = async (req, res) => {
    try {
        const secretKey = process.env.PAYSTACK_SECRET_KEY;
        if (!secretKey) {
            return res.status(400).send('Paystack secret key not configured');
        }

        const signature = req.headers['x-paystack-signature'];
        const payload = req.rawBody || JSON.stringify(req.body);
        const expectedSignature = crypto
            .createHmac('sha512', secretKey)
            .update(payload)
            .digest('hex');

        if (!signature || signature !== expectedSignature) {
            return res.status(401).send('Invalid signature');
        }

        const event = req.body;
        if (event?.event === 'charge.success' && event.data?.reference) {
            const order = await Order.findOne({ paymentId: event.data.reference });
            if (order && order.paymentStatus !== 'paid') {
                order.paymentStatus = 'paid';
                if (order.status === 'pending') order.status = 'confirmed';
                await order.save();
            }
        }

        res.status(200).json({ received: true });
    } catch (error) {
        console.error('Paystack webhook error:', error);
        res.status(500).json({ received: false });
    }
};

module.exports = {
    getPaymentConfig,
    initializePayment,
    verifyPayment,
    handleWebhook
};
