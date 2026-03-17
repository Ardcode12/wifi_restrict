const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
require('dotenv').config();

const connectDB = require('./src/config/db');

const app = express();
const PORT = process.env.PORT || 5000;

// ─── CORS Configuration ──────────────────────────────────────────────────────
const allowedOrigins = process.env.CORS_ORIGINS
    ? process.env.CORS_ORIGINS.split(',').map(s => s.trim())
    : ['http://localhost:5173', 'http://localhost:5174'];

app.use(cors({
    origin: (origin, callback) => {
        // Allow requests with no origin (curl, mobile apps, Squid helpers)
        if (!origin) return callback(null, true);
        if (allowedOrigins.includes(origin)) {
            return callback(null, true);
        }
        return callback(new Error(`CORS: Origin ${origin} not allowed`));
    },
    credentials: true,
}));

// ─── Tunnel Compatibility ─────────────────────────────────────────────────────
app.set('trust proxy', 1);

// ─── Middleware ───────────────────────────────────────────────────────────────
app.use(express.json());
app.use(helmet());
app.use(morgan('dev'));

// ─── Database Connection ──────────────────────────────────────────────────────
connectDB().then(async () => {
    // Legacy Squid services — only load if SQUID_ENABLED=true
    // When using the Node.js proxy (proxy.js), these are not needed
    if (process.env.SQUID_ENABLED === 'true') {
        try {
            const { initSync } = require('./src/services/squidConfigSync');
            await initSync();
        } catch (err) {
            console.warn('[Startup] Squid config sync skipped:', err.message);
        }

        try {
            const { startLogParser } = require('./src/services/squidLogParser');
            startLogParser();
        } catch (err) {
            console.warn('[Startup] Squid log parser skipped:', err.message);
        }
    }
});

// ─── Route Imports ────────────────────────────────────────────────────────────
const authRoutes = require('./src/routes/authRoutes');
const userRoutes = require('./src/routes/userRoutes');
const blockedWebsiteRoutes = require('./src/routes/blockedWebsiteRoutes');
const logRoutes = require('./src/routes/logRoutes');
const proxyRoutes = require('./src/routes/proxyRoutes');
const sessionRoutes = require('./src/routes/sessionRoutes');

// ─── Health & Root ────────────────────────────────────────────────────────────
app.get('/', (req, res) => {
    res.json({
        success: true,
        service: 'WiFi Restrict API',
        version: '1.0.0',
    });
});

app.get('/api/health', (req, res) => {
    res.json({
        success: true,
        status: 'ok',
        timestamp: new Date().toISOString(),
        uptime: Math.floor(process.uptime()),
    });
});

// ─── Mount Routes ─────────────────────────────────────────────────────────────
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/blocked-websites', blockedWebsiteRoutes);
app.use('/api/logs', logRoutes);
app.use('/api/proxy', proxyRoutes);
app.use('/api/sessions', sessionRoutes);

// ─── Seed Admin (remove in production) ────────────────────────────────────────
const User = require('./src/models/User');
app.post('/api/seed-admin', async (req, res) => {
    try {
        const adminExists = await User.findOne({ username: 'admin' });
        if (adminExists) {
            await User.deleteOne({ username: 'admin' });
        }
        await User.create({
            username: 'admin',
            password: 'password123',
            name: 'System Administrator',
            role: 'admin',
            isActive: true
        });
        res.json({ success: true, message: 'Admin user created! Username: admin, Password: password123' });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// ─── Error Handling ───────────────────────────────────────────────────────────
app.use((req, res, next) => {
    res.status(404).json({
        success: false,
        message: `Not Found - ${req.originalUrl}`,
    });
});

app.use((err, req, res, next) => {
    const statusCode = res.statusCode === 200 ? 500 : res.statusCode;
    res.status(statusCode).json({
        success: false,
        message: err.message,
        stack: process.env.NODE_ENV === 'production' ? undefined : err.stack,
    });
});

// ─── Start Server ─────────────────────────────────────────────────────────────
app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on port ${PORT}`);
    console.log(`Allowed CORS origins: ${allowedOrigins.join(', ')}`);
});
