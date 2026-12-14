const express = require('express');
const { protect, authorize } = require('../middleware/auth');
const {
    validateCoupon,
    getFeaturedPromos,
    listCoupons,
    createCoupon,
    updateCoupon,
    deleteCoupon
} = require('../controllers/couponController');

const router = express.Router();

router.get('/featured', getFeaturedPromos);
router.post('/validate', validateCoupon);

router.get('/', protect, authorize('ADMIN'), listCoupons);
router.post('/', protect, authorize('ADMIN'), createCoupon);
router.put('/:id', protect, authorize('ADMIN'), updateCoupon);
router.delete('/:id', protect, authorize('ADMIN'), deleteCoupon);

module.exports = router;
