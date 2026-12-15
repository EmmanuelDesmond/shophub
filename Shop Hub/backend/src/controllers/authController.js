const { validationResult } = require('express-validator');
const User = require('../models/User');
const StoreSettings = require('../models/StoreSettings');
const { generateToken } = require('../utils/jwt');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const { OAuth2Client } = require('google-auth-library');
const { sendPasswordResetEmail, isEmailConfigured } = require('../utils/email');
const googleOAuthClient = new OAuth2Client();

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const normalizeEmail = (email) => (typeof email === 'string' ? email.trim().toLowerCase() : '');
const emailQuery = (email) => ({
    email: {
        $regex: `^${escapeRegex(normalizeEmail(email))}$`,
        $options: 'i'
    }
});

const normalizeRole = (role) => {
    const normalizedRole = String(role || 'CUSTOMER').toUpperCase();
    return normalizedRole === 'USER' ? 'CUSTOMER' : normalizedRole;
};

const publicUser = (user) => ({
    id: user._id,
    firstName: user.firstName || user.name?.split(' ')[0] || '',
    lastName: user.lastName || user.name?.split(' ').slice(1).join(' ') || '',
    name: user.name,
    username: user.username,
    email: user.email,
    phone: user.phone,
    avatar: user.avatar,
    bankName: user.bankName,
    accountNumber: user.accountNumber,
    accountName: user.accountName,
    role: normalizeRole(user.role),
    status: user.status || (user.isActive === false ? 'DISABLED' : 'ACTIVE'),
    addresses: user.addresses,
    wishlist: user.wishlist,
    createdAt: user.createdAt,
    lastLoginAt: user.lastLoginAt || user.lastLogin
});

const createRegisteredUser = async ({ name, firstName, lastName, username, email, password, phone, role }) => {
    const normalizedEmail = normalizeEmail(email);
    const existingUser = await User.findOne(emailQuery(normalizedEmail));
    if (existingUser) return null;

    const hashedPassword = await bcrypt.hash(password, 12);
    const user = await User.create({
        name: name || [firstName, lastName].filter(Boolean).join(' '),
        firstName,
        lastName,
        username,
        email: normalizedEmail,
        passwordHash: hashedPassword,
        password: hashedPassword,
        phone,
        role
    });

    user.lastLoginAt = new Date();
    user.lastLogin = user.lastLoginAt;
    await user.save();
    return user;
};

// @desc    Register user
// @route   POST /api/auth/register
// @access  Public
const register = async (req, res, next) => {
    try {
        // Check for validation errors
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({
                success: false,
                message: 'Validation failed',
                errors: errors.array()
            });
        }

        const { name, firstName, lastName, username, email, password, phone } = req.body;

        // Check if user exists (case-insensitive)
        const existingUser = await User.findOne(emailQuery(email));
        if (existingUser) {
            return res.status(400).json({
                success: false,
                message: 'User already exists with this email'
            });
        }

        const user = await createRegisteredUser({
            name,
            firstName,
            lastName,
            username,
            email,
            password,
            phone,
            role: 'CUSTOMER'
        });

        // Generate token
        const token = generateToken(user._id);

        // Update last login
        user.lastLogin = new Date();
        await user.save();

        res.status(201).json({
            success: true,
            message: 'User registered successfully',
            data: {
                user: publicUser(user),
                token
            }
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Register vendor
// @route   POST /api/auth/vendor/register
// @access  Public
const registerVendor = async (req, res, next) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ success: false, message: 'Validation failed', errors: errors.array() });
        }

        const settings = await StoreSettings.getSettings();
        if (settings && settings.allowVendorRegistration === false) {
            return res.status(403).json({
                success: false,
                message: 'Vendor registration is currently paused by the marketplace administrator.'
            });
        }

        const { name, firstName, lastName, username, email, password, phone } = req.body;
        const user = await createRegisteredUser({
            name,
            firstName,
            lastName,
            username,
            email,
            password,
            phone,
            role: 'VENDOR'
        });

        if (!user) {
            return res.status(400).json({ success: false, message: 'User already exists with this email' });
        }

        const token = generateToken(user._id);
        return res.status(201).json({
            success: true,
            message: 'Vendor account registered successfully',
            data: { user: publicUser(user), token }
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Login user
// @route   POST /api/auth/login
// @access  Public
const login = async (req, res, next) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({
                success: false,
                message: 'Validation failed',
                errors: errors.array()
            });
        }

        const { email, password } = req.body;
        const normalizedEmail = normalizeEmail(email);

        // Check for user (case-insensitive)
        const user = await User.findOne(emailQuery(normalizedEmail)).select('+password +passwordHash');
        if (!user) {
            return res.status(401).json({
                success: false,
                message: 'Invalid credentials'
            });
        }

        // Check if account is active
        if (!user.isActive || user.status === 'SUSPENDED' || user.status === 'DISABLED') {
            return res.status(401).json({
                success: false,
            message: 'Account is suspended or deactivated'
            });
        }

        // Check password
        const isMatch = await user.comparePassword(password);
        if (!isMatch) {
            return res.status(401).json({
                success: false,
                message: 'Invalid credentials'
            });
        }

        // Generate token
        const token = generateToken(user._id);

        // Update last login
        user.lastLoginAt = new Date();
        user.lastLogin = user.lastLoginAt;
        await user.save();

        res.json({
            success: true,
            message: 'Login successful',
            data: {
                user: publicUser(user),
                token
            }
        });
    } catch (error) {
        next(error);
    }
};

const getGoogleConfig = (req, res) => {
    res.json({
        success: true,
        data: {
            clientId: process.env.GOOGLE_CLIENT_ID || ''
        }
    });
};

const googleLogin = async (req, res, next) => {
    const clientId = process.env.GOOGLE_CLIENT_ID;
    if (!clientId) {
        return res.status(503).json({
            success: false,
            message: 'Google sign-in is not configured.'
        });
    }

    const { credential } = req.body;
    if (typeof credential !== 'string' || !credential) {
        return res.status(400).json({ success: false, message: 'Google credential is required.' });
    }

    let payload;
    try {
        const ticket = await googleOAuthClient.verifyIdToken({
            idToken: credential,
            audience: clientId
        });
        payload = ticket.getPayload();
    } catch {
        return res.status(401).json({ success: false, message: 'Google sign-in could not be verified.' });
    }

    if (!payload?.sub || !payload.email || (payload.email_verified !== true && payload.email_verified !== 'true')) {
        return res.status(401).json({ success: false, message: 'A verified Google email is required.' });
    }

    try {
        const email = normalizeEmail(payload.email);
        let user = await User.findOne({ googleId: payload.sub }).select('+password +passwordHash');

        if (user && normalizeEmail(user.email) !== email) {
            return res.status(409).json({
                success: false,
                message: 'The email on this Google account has changed. Contact support to update your account.'
            });
        }

        if (!user) {
            user = await User.findOne(emailQuery(email)).select('+password +passwordHash');
        }

        if (user && user.googleId && user.googleId !== payload.sub) {
            return res.status(409).json({
                success: false,
                message: 'This email is already linked to another Google account.'
            });
        }

        if (user && (!user.isActive || ['SUSPENDED', 'DISABLED'].includes(String(user.status || '').toUpperCase()))) {
            return res.status(403).json({ success: false, message: 'This account is suspended or deactivated.' });
        }

        if (!user) {
            user = await User.create({
                email,
                googleId: payload.sub,
                name: payload.name || email,
                firstName: payload.given_name,
                lastName: payload.family_name,
                avatar: payload.picture,
                emailVerified: true,
                role: 'CUSTOMER',
                status: 'ACTIVE',
                isActive: true
            });
        }

        user.googleId = payload.sub;
        user.emailVerified = true;
        if (!user.avatar && payload.picture) user.avatar = payload.picture;
        user.lastLoginAt = new Date();
        user.lastLogin = user.lastLoginAt;
        await user.save();

        const token = generateToken(user._id);
        return res.json({
            success: true,
            message: 'Google sign-in successful.',
            data: {
                user: publicUser(user),
                token
            }
        });
    } catch (error) {
        return next(error);
    }
};

// @desc    Get current logged in user
// @route   GET /api/auth/me
// @access  Private
const getMe = async (req, res, next) => {
    try {
        const user = await User.findById(req.user._id)
            .populate('wishlist', 'name images price rating')
            .populate('ordersCount');

        res.json({
            success: true,
            data: publicUser(user)
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Update user profile
// @route   PUT /api/auth/profile
// @access  Private
const updateProfile = async (req, res, next) => {
    try {
        const fieldsToUpdate = {
            name: req.body.name,
            firstName: req.body.firstName,
            lastName: req.body.lastName,
            phone: req.body.phone,
            avatar: req.body.avatar,
            bankName: req.body.bankName,
            accountNumber: req.body.accountNumber,
            accountName: req.body.accountName
        };

        // Remove undefined fields
        Object.keys(fieldsToUpdate).forEach(key =>
            fieldsToUpdate[key] === undefined && delete fieldsToUpdate[key]
        );

        const user = await User.findByIdAndUpdate(req.user._id, fieldsToUpdate, {
            new: true,
            runValidators: true
        });

        res.json({
            success: true,
            message: 'Profile updated successfully',
            data: publicUser(user)
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Change password
// @route   PUT /api/auth/change-password
// @access  Private
const changePassword = async (req, res, next) => {
    try {
        const { currentPassword, newPassword } = req.body;

        // Get user with password hashes
        const user = await User.findById(req.user._id).select('+password +passwordHash');
        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        // Check current password
        const isMatch = await user.comparePassword(currentPassword);
        if (!isMatch) {
            return res.status(400).json({
                success: false,
                message: 'Current password is incorrect'
            });
        }

        // Hash and update password
        const hashedPassword = await bcrypt.hash(newPassword, 12);
        user.password = hashedPassword;
        user.passwordHash = hashedPassword;
        await user.save();

        res.json({
            success: true,
            message: 'Password changed successfully'
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Logout user
// @route   POST /api/auth/logout
// @access  Private
const logout = async (req, res, next) => {
    try {
        // In a stateless JWT system, logout is handled on the client side
        // by removing the token. We can optionally implement token blacklisting here.
        res.json({
            success: true,
            message: 'Logged out successfully'
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Request password reset
// @route   POST /api/auth/forgot-password
// @access  Public
const forgotPassword = async (req, res, next) => {
    try {
        const { email } = req.body;
        const normalizedEmail = normalizeEmail(email);
        const resetBaseUrl = process.env.FRONTEND_URL || process.env.RENDER_EXTERNAL_URL;
        if (!isEmailConfigured() || !resetBaseUrl) {
            return res.status(503).json({
                success: false,
                message: 'Password reset email is not configured.'
            });
        }

        const user = await User.findOne({ email: normalizedEmail });
        if (user) {
            const resetToken = generateToken(user._id);
            const resetTokenExpiry = new Date(Date.now() + 10 * 60 * 1000);
            user.resetPasswordToken = resetToken;
            user.resetPasswordExpiry = resetTokenExpiry;
            await user.save();
            await sendPasswordResetEmail({
                to: user.email,
                name: user.name,
                resetUrl: `${resetBaseUrl.replace(/\/+$/, '')}/reset-password?token=${encodeURIComponent(resetToken)}`
            });
        }

        res.json({
            success: true,
            message: 'If an account exists for that email, password reset instructions have been sent.'
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Reset password with token
// @route   POST /api/auth/reset-password
// @access  Public
const resetPassword = async (req, res, next) => {
    try {
        const { token, newPassword } = req.body;

        if (!token || !newPassword) {
            return res.status(400).json({
                success: false,
                message: 'Token and new password are required'
            });
        }

        // Verify token and find user
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const user = await User.findById(decoded.userId);

        const resetExpiry = user?.resetPasswordExpiry ? new Date(user.resetPasswordExpiry).getTime() : NaN;
        if (!user || user.resetPasswordToken !== token || !Number.isFinite(resetExpiry) || resetExpiry < Date.now()) {
            return res.status(400).json({
                success: false,
                message: 'Invalid or expired reset token'
            });
        }

        // Hash and update password
        const hashedPassword = await bcrypt.hash(newPassword, 12);
        user.password = hashedPassword;
        user.passwordHash = hashedPassword;
        user.resetPasswordToken = undefined;
        user.resetPasswordExpiry = undefined;
        await user.save();

        res.json({
            success: true,
            message: 'Password reset successfully'
        });
    } catch (error) {
        next(error);
    }
};

module.exports = {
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
};