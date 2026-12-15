const express = require('express');
const { body } = require('express-validator');
const {
    register,
    registerVendor,
    login,
    getGoogleConfig,
    googleLogin,
    getMe,
    updateProfile,
    changePassword,
    logout,
    forgotPassword,
    resetPassword
} = require('../controllers/authController');
const { protect } = require('../middleware/auth');

const router = express.Router();

// Validation rules
const registerValidation = [
    body('name')
        .trim()
        .isLength({ min: 2, max: 50 })
        .withMessage('Name must be between 2 and 50 characters'),
    body('email')
        .isEmail()
        .normalizeEmail()
        .withMessage('Please provide a valid email'),
    body('password')
        .isLength({ min: 6 })
        .withMessage('Password must be at least 6 characters long')
];

const loginValidation = [
    body('email')
        .isEmail()
        .normalizeEmail()
        .withMessage('Please provide a valid email'),
    body('password')
        .notEmpty()
        .withMessage('Password is required')
];

// Public routes
router.post('/register', registerValidation, register);
router.post('/vendor/register', registerValidation, registerVendor);
router.post('/login', loginValidation, login);
router.get('/google/config', getGoogleConfig);
router.post('/google', body('credential').isString().notEmpty(), googleLogin);
router.post('/forgot-password', [
    body('email')
        .isEmail()
        .normalizeEmail()
        .withMessage('Please provide a valid email')
], forgotPassword);
router.post('/reset-password', [
    body('token').notEmpty().withMessage('Reset token is required'),
    body('newPassword').isLength({ min: 6 }).withMessage('New password must be at least 6 characters')
], resetPassword);

// Protected routes
router.get('/me', protect, getMe);
router.put('/profile', protect, [
    body('name').optional().trim().isLength({ min: 2, max: 50 }),
    body('phone').optional().trim()
], updateProfile);
router.put('/change-password', protect, [
    body('currentPassword').notEmpty().withMessage('Current password is required'),
    body('newPassword').isLength({ min: 6 }).withMessage('New password must be at least 6 characters')
], changePassword);
router.post('/logout', protect, logout);

module.exports = router;