const { verifyToken } = require('../utils/jwt');
const User = require('../models/User');

const normalizeRole = (role) => {
    const normalizedRole = String(role || '').toUpperCase();
    return normalizedRole === 'USER' ? 'CUSTOMER' : normalizedRole;
};

const protect = async (req, res, next) => {
    try {
        let token;

        // Check for token in header
        if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
            token = req.headers.authorization.split(' ')[1];
        }

        // Check for token in cookies
        if (!token && req.cookies?.token) {
            token = req.cookies.token;
        }

        if (!token) {
            return res.status(401).json({
                success: false,
                message: 'Not authorized to access this route'
            });
        }

        try {
            // Verify token
            const decoded = verifyToken(token);

            // Get user from token
            const user = await User.findById(decoded.userId).select('-password');

            if (!user) {
                return res.status(401).json({
                    success: false,
                    message: 'User not found'
                });
            }

            if (!user.isActive || user.status === 'SUSPENDED' || user.status === 'DISABLED') {
                return res.status(401).json({
                    success: false,
                    message: 'User account is deactivated'
                });
            }

            user.role = normalizeRole(user.role);
            req.user = user;
            next();
        } catch (error) {
            return res.status(401).json({
                success: false,
                message: 'Not authorized to access this route'
            });
        }
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: 'Server error'
        });
    }
};

const authorize = (...roles) => {
    return (req, res, next) => {
        if (!req.user) {
            return res.status(401).json({
                success: false,
                message: 'User not authenticated'
            });
        }

        if (!roles.map(normalizeRole).includes(normalizeRole(req.user.role))) {
            return res.status(403).json({
                success: false,
                message: `User role ${req.user.role} is not authorized to access this route`
            });
        }

        next();
    };
};

const optionalAuth = async (req, res, next) => {
    try {
        let token;

        if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
            token = req.headers.authorization.split(' ')[1];
        }

        if (token) {
            try {
                const decoded = verifyToken(token);
                const user = await User.findById(decoded.userId).select('-password');
                if (user && user.isActive && user.status !== 'SUSPENDED' && user.status !== 'DISABLED') {
                    user.role = normalizeRole(user.role);
                    req.user = user;
                }
            } catch (error) {
                // Token is invalid, but we don't throw error for optional auth
            }
        }

        next();
    } catch (error) {
        next();
    }
};

module.exports = {
    protect,
    authorize,
    optionalAuth
};