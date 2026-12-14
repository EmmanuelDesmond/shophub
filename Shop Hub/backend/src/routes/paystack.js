const express = require('express');
const { body } = require('express-validator');
const {
    getPaymentConfig,
    initializePayment,
    verifyPayment,
    handleWebhook
} = require('../controllers/paystackController');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.get('/config', getPaymentConfig);
router.post('/webhook', handleWebhook);

const initializeValidation = [
    body('email').isEmail().withMessage('Valid email is required'),
    body('amount').optional().isInt({ min: 100 }).withMessage('Amount must be at least 100 kobo')
];

const verifyValidation = [
    body('reference').notEmpty().withMessage('Payment reference is required'),
    body('items').isArray({ min: 1 }).withMessage('Order items are required'),
    body('items.*.productId').isMongoId().withMessage('Valid product ID is required'),
    body('items.*.quantity').isInt({ min: 1 }).withMessage('Quantity must be at least 1'),
    body('shippingAddress.street').notEmpty().withMessage('Shipping street is required'),
    body('shippingAddress.city').notEmpty().withMessage('Shipping city is required'),
    body('shippingAddress.state').notEmpty().withMessage('Shipping state is required'),
    body('shippingAddress.country').notEmpty().withMessage('Shipping country is required')
];

router.post('/initialize', protect, initializeValidation, initializePayment);
router.post('/verify', protect, verifyValidation, verifyPayment);

module.exports = router;
