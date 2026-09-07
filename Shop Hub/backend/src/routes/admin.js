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
    listCategories,
    getAnalytics
} = require('../controllers/adminController');

const router = express.Router();
router.use(protect, authorize('ADMIN'));
router.get('/overview', getOverview);
router.get('/orders', listOrders);
router.patch('/orders/:id', updateOrder);
router.get('/products', listProducts);
router.patch('/products/:id/status', updateProductStatus);
router.get('/categories', listCategories);
router.get('/analytics', getAnalytics);
router.get('/users', listUsers);
router.get('/users/admins', listAdminUsers);
router.post('/users/admins', createAdminUser);
router.patch('/users/:id/status', updateUserStatus);

module.exports = router;
