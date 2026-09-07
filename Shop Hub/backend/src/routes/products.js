const express = require('express');
const {
    getProducts,
    getProduct,
    getFeaturedProducts,
    getProductsByCategory,
    searchProducts,
    getProductReviews,
    addProductReview,
    createProduct,
    getVendorProducts,
    updateProductStock,
    deleteProduct
} = require('../controllers/productController');
const { protect, authorize } = require('../middleware/auth');
const upload = require('../middleware/upload');

const uploadImage = upload.single('image');
const router = express.Router();

// Public routes
router.get('/', getProducts);
router.get('/featured', getFeaturedProducts);
router.get('/category/:category', getProductsByCategory);
router.get('/search', searchProducts);

// Vendor routes
router.get('/vendor', protect, authorize('VENDOR', 'ADMIN'), getVendorProducts);
router.delete('/:id', protect, authorize('VENDOR', 'ADMIN'), deleteProduct);
router.put('/:id/stock', protect, authorize('VENDOR', 'ADMIN'), updateProductStock);

router.get('/:id', getProduct);
router.get('/:id/reviews', getProductReviews);

// Protected routes
router.post('/', protect, authorize('VENDOR', 'ADMIN'), uploadImage, createProduct);
router.post('/:id/reviews', protect, addProductReview);

module.exports = router;