const express = require('express');
const { body } = require('express-validator');
const { initializePayment, verifyPayment } = require('../controllers/paystackController');
const { protect } = require('../middleware/auth');

const router = express.Router();
router.use(protect);

const initializeValidation = [
    body('amount').isInt({ min: 100 }).withMessage('Amount must be at least 100 kobo'),
    body('email').isEmail().withMessage('Valid email is required')
];

const verifyValidation = [
    body('reference').notEmpty().withMessage('Payment reference is required'),
    body('items').isArray({ min: 1 }).withMessage('Order items are required'),
    body('items.*.productId').isMongoId().withMessage('Valid product ID is required'),
    body('items.*.quantity').isInt({ min: 1 }).withMessage('Quantity must be at least 1'),
    body('shippingAddress.street').notEmpty().withMessage('Shipping street is required'),
    body('shippingAddress.city').notEmpty().withMessage('Shipping city is required'),
    body('shippingAddress.state').notEmpty().withMessage('Shipping state is required'),
    body('shippingAddress.postcode').notEmpty().withMessage('Shipping postcode is required'),
    body('shippingAddress.country').notEmpty().withMessage('Shipping country is required'),
    body('paymentMethod').equals('paystack').withMessage('Payment method must be paystack')
];

router.post('/initialize', initializeValidation, initializePayment);
router.post('/verify', verifyValidation, verifyPayment);

module.exports = router;
