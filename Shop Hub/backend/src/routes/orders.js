const express = require('express');
const { body } = require('express-validator');
const {
    createOrder,
    getUserOrders,
    getOrder,
    updateOrderStatus,
    cancelOrder,
    requestReturn,
    getMyReturns,
    getAllOrders
} = require('../controllers/orderController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

const orderValidation = [
    body('items').isArray({ min: 1 }).withMessage('At least one item is required'),
    body('items.*.productId').isMongoId().withMessage('Valid product ID is required'),
    body('items.*.quantity').isInt({ min: 1 }).withMessage('Quantity must be at least 1'),
    body('shippingAddress.street').notEmpty().withMessage('Street address is required'),
    body('shippingAddress.city').notEmpty().withMessage('City is required'),
    body('shippingAddress.state').notEmpty().withMessage('State is required'),
    body('shippingAddress.country').notEmpty().withMessage('Country is required'),
    body('paymentMethod').isIn(['card', 'paypal', 'bank_transfer', 'cash_on_delivery', 'paystack']).withMessage('Valid payment method is required')
];

router.use(protect);

router.post('/', orderValidation, createOrder);
router.get('/', getUserOrders);
router.get('/returns/my', getMyReturns);
router.get('/admin/all', authorize('ADMIN'), getAllOrders);
router.put('/:id/status', authorize('ADMIN'), updateOrderStatus);
router.post('/:id/return', requestReturn);
router.put('/:id/cancel', cancelOrder);
router.get('/:id', getOrder);

module.exports = router;
