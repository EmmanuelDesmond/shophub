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
    updateProduct,
    getVendorProducts,
    updateProductStock,
    deleteProduct
} = require('../controllers/productController');
const { protect, authorize, optionalAuth } = require('../middleware/auth');
const upload = require('../middleware/upload');

const uploadImage = upload.single('image');
const router = express.Router();

// Public routes
router.get('/', getProducts);
router.get('/featured', getFeaturedProducts);
router.get('/category/:category', getProductsByCategory);
router.get('/search', searchProducts);

// Vendor / Admin routes
router.get('/vendor', protect, authorize('VENDOR', 'ADMIN'), getVendorProducts);
router.post('/', protect, authorize('VENDOR', 'ADMIN'), uploadImage, createProduct);
router.put('/:id', protect, authorize('VENDOR', 'ADMIN'), uploadImage, updateProduct);
router.put('/:id/stock', protect, authorize('VENDOR', 'ADMIN'), updateProductStock);
router.delete('/:id', protect, authorize('VENDOR', 'ADMIN'), deleteProduct);

// Single product & reviews
router.get('/:id', optionalAuth, getProduct);
router.get('/:id/reviews', getProductReviews);
router.post('/:id/reviews', protect, addProductReview);

module.exports = router;
