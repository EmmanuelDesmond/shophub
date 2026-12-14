const express = require('express');
const { protect, authorize } = require('../middleware/auth');
const {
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
} = require('../controllers/adminController');

const router = express.Router();
router.use(protect, authorize('ADMIN'));

router.get('/overview', getOverview);
router.get('/orders', listOrders);
router.patch('/orders/:id', updateOrder);
router.get('/products', listProducts);
router.patch('/products/:id/status', updateProductStatus);
router.patch('/products/:id/stock', updateProductStockAdmin);
router.get('/categories', listCategories);
router.get('/payments', getPayments);
router.get('/commissions', getCommissions);
router.get('/payouts', listPayouts);
router.patch('/payouts/:id', updatePayoutStatus);
router.get('/returns', listReturns);
router.patch('/returns/:id', updateReturnStatus);
router.get('/reviews', listReviews);
router.delete('/reviews/:productId/:reviewId', deleteReview);
router.get('/support', listSupportTickets);
router.patch('/support/:id', updateSupportTicket);
router.get('/settings', getAdminSettings);
router.put('/settings', updateAdminSettings);
router.patch('/settings/maintenance', toggleMaintenanceMode);
router.get('/delivery', getDeliveryOverview);
router.get('/audit-logs', listAuditLogs);
router.get('/analytics', getAnalytics);
router.get('/users', listUsers);
router.get('/users/admins', listAdminUsers);
router.post('/users/admins', createAdminUser);
router.get('/users/:id/details', getUserDetails);
router.patch('/users/:id/status', updateUserStatus);

module.exports = router;
