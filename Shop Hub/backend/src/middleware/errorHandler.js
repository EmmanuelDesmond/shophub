const errorHandler = (err, req, res, next) => {
    let error = { ...err };
    error.message = err.message;

    // Log error
    console.error(err);

    // Invalid database UUIDs should behave like missing resources.
    if (err.name === 'CastError' || err.code === '22P02') {
        const message = 'Resource not found';
        error = { message, statusCode: 404 };
    }

    if (err.code === '23505') {
        const field = err.constraint?.includes('email') ? 'email'
            : err.constraint?.includes('username') ? 'username'
                : err.constraint?.includes('coupon_code') ? 'code' : 'value';
        const message = `${field.charAt(0).toUpperCase() + field.slice(1)} already exists`;
        error = { message, statusCode: 400 };
    }

    // JWT errors
    if (err.name === 'JsonWebTokenError') {
        const message = 'Invalid token';
        error = { message, statusCode: 401 };
    }

    if (err.name === 'TokenExpiredError') {
        const message = 'Token expired';
        error = { message, statusCode: 401 };
    }

    res.status(error.statusCode || 500).json({
        success: false,
        message: error.message || 'Server Error',
        ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
    });
};

module.exports = errorHandler;