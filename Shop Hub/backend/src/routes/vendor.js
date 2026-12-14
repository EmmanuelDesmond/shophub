const express = require('express');
const { protect, authorize } = require('../middleware/auth');
const {
    getVendorOverview,
    getVendorOrders,
    updateVendorOrderStatus,
    getVendorPayouts,
    requestVendorPayout,
    getVendorReviews,
    updateVendorBankDetails
} = require('../controllers/vendorController');

const router = express.Router();
router.use(protect, authorize('VENDOR', 'ADMIN'));

router.get('/overview', getVendorOverview);
router.get('/orders', getVendorOrders);
router.patch('/orders/:id/status', updateVendorOrderStatus);
router.get('/payouts', getVendorPayouts);
router.post('/payouts', requestVendorPayout);
router.get('/reviews', getVendorReviews);
router.put('/bank-details', updateVendorBankDetails);

module.exports = router;
