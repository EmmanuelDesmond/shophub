const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const path = require('path');
const fs = require('fs');
require('dotenv').config();
const { checkDatabase, closeDatabase, migrateDatabase } = require('./src/db/postgres');

const app = express();

// Trust reverse proxy in hosted environments (Render, Railway, Fly, Nginx)
app.set('trust proxy', 1);

// Security middleware
app.use(helmet({
    crossOriginOpenerPolicy: { policy: 'same-origin-allow-popups' },
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    contentSecurityPolicy: {
        directives: {
            defaultSrc: ["'self'"],
            scriptSrc: ["'self'", "'unsafe-inline'", 'https://js.paystack.co', 'https://accounts.google.com'],
            styleSrc: ["'self'", 'https:', "'unsafe-inline'"],
            imgSrc: ["'self'", 'data:', 'blob:', 'https:', 'http://localhost:5000', 'https://res.cloudinary.com'],
            connectSrc: ["'self'", 'http://localhost:5000', 'https://api.paystack.co', 'https://accounts.google.com', process.env.FRONTEND_URL, process.env.RENDER_EXTERNAL_URL].filter(Boolean),
            frameSrc: ["'self'", 'https://checkout.paystack.com', 'https://js.paystack.co', 'https://accounts.google.com'],
            fontSrc: ["'self'", 'https:', 'data:'],
            objectSrc: ["'none'"],
            baseUri: ["'self'"],
            formAction: ["'self'"],
            frameAncestors: ["'self'"]
        }
    }
}));

const allowedOrigins = [
    process.env.FRONTEND_URL,
    process.env.RENDER_EXTERNAL_URL,
    ...(process.env.CORS_ORIGINS ? process.env.CORS_ORIGINS.split(',').map((s) => s.trim()) : []),
    'https://bayaco.com.ng',
    'https://www.bayaco.com.ng',
    'http://localhost:5173',
    'http://localhost:5174',
    'http://localhost:5175',
    'http://localhost:5176',
    'http://127.0.0.1:5173'
].filter(Boolean);

app.use(cors({
    origin: (origin, callback) => {
        if (!origin || allowedOrigins.includes(origin) || process.env.NODE_ENV !== 'production') {
            return callback(null, true);
        }
        return callback(new Error('Not allowed by CORS'));
    },
    credentials: true
}));

// Body parsing middleware (preserve rawBody for Paystack webhook verification)
app.use(express.json({
    limit: '10mb',
    verify: (req, res, buf) => {
        req.rawBody = buf.toString();
    }
}));
app.use(express.urlencoded({ extended: true }));

// Serve locally stored fallback uploads
const uploadsPath = path.join(__dirname, 'uploads');
app.use('/uploads', express.static(uploadsPath));

// Rate limiting
const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 50,
    standardHeaders: true,
    legacyHeaders: false,
    handler: (req, res) => {
        res.status(429).json({
            success: false,
            message: 'Too many authentication attempts, please try again later.'
        });
    }
});

const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 800,
    standardHeaders: true,
    legacyHeaders: false,
    handler: (req, res) => {
        res.status(429).json({
            success: false,
            message: 'Too many requests, please try again later.'
        });
    }
});

app.use('/api/auth', authLimiter);
app.use('/api', apiLimiter);

// API Routes
app.use('/api/auth', require('./src/routes/auth'));
app.use('/api/products', require('./src/routes/products'));
app.use('/api/users', require('./src/routes/users'));
app.use('/api/orders', require('./src/routes/orders'));
app.use('/api/paystack', require('./src/routes/paystack'));
app.use('/api/categories', require('./src/routes/categories'));
app.use('/api/admin', require('./src/routes/admin'));
app.use('/api/coupons', require('./src/routes/coupons'));
app.use('/api/vendor', require('./src/routes/vendor'));
app.use('/api/support', require('./src/routes/support'));
app.use('/api/settings', require('./src/routes/settings'));
app.use('/api/assistant', require('./src/routes/assistant'));

// Health check
app.get('/api/health', async (req, res) => {
    try {
        await checkDatabase();
        res.json({
            status: 'OK',
            database: 'connected',
            timestamp: new Date().toISOString()
        });
    } catch (error) {
        res.status(503).json({
            status: 'ERROR',
            database: 'disconnected',
            timestamp: new Date().toISOString()
        });
    }
});

// Serve built frontend in unified production deployments when dist/ exists
const distPath = path.resolve(__dirname, '..', 'dist');
if (fs.existsSync(distPath)) {
    app.use(express.static(distPath, {
        setHeaders: (res, filePath) => {
            if (path.basename(filePath) === 'index.html') {
                res.setHeader('Cache-Control', 'no-store');
            }
        }
    }));
    app.get(/^\/assets(?:\/|$)/, (req, res) => {
        res.sendStatus(404);
    });
    app.get(/^(?!\/(?:api|uploads|assets)(?:\/|$)).*/, (req, res) => {
        res.setHeader('Cache-Control', 'no-store');
        res.sendFile(path.join(distPath, 'index.html'));
    });
}

// 404 handler for unknown API routes
app.use((req, res) => {
    res.status(404).json({ success: false, message: 'Route not found' });
});

// Error handling middleware (must be last)
const errorHandler = require('./src/middleware/errorHandler');
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

const startServer = async () => {
    try {
        await migrateDatabase();
        await checkDatabase();
        const server = app.listen(PORT, () => {
            console.log(`Server running on port ${PORT}`);
        });

        const shutdown = () => {
            server.close(async () => {
                try {
                    await closeDatabase();
                } catch (error) {
                    console.error('Error closing Supabase Postgres pool:', error);
                    process.exitCode = 1;
                }
            });
        };
        process.once('SIGINT', shutdown);
        process.once('SIGTERM', shutdown);
    } catch (error) {
        console.error('Supabase Postgres connection error:', error);
        process.exitCode = 1;
    }
};

if (require.main === module) startServer();

module.exports = app;
