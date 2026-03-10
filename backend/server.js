const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
require('dotenv').config();

const connectDB = require('./src/config/db');

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(express.json());
app.use(cors());
app.use(helmet());
app.use(morgan('dev'));

// Connect to Database
connectDB().then(async () => {
    // After DB is connected, start Phase 3 services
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
});

// Route Imports
const authRoutes = require('./src/routes/authRoutes');
const userRoutes = require('./src/routes/userRoutes');
const blockedWebsiteRoutes = require('./src/routes/blockedWebsiteRoutes');
const logRoutes = require('./src/routes/logRoutes');
const proxyRoutes = require('./src/routes/proxyRoutes');
const sessionRoutes = require('./src/routes/sessionRoutes');

// Basic route
app.get('/', (req, res) => {
    res.send('WiFi Restrict API is running...');
});

// Mount Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/blocked-websites', blockedWebsiteRoutes);
app.use('/api/logs', logRoutes);
app.use('/api/proxy', proxyRoutes);       // Phase 3: Squid proxy auth
app.use('/api/sessions', sessionRoutes);   // Phase 3: Active sessions

// One-time seed endpoint (for creating initial admin — remove in production)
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
        res.json({ message: 'Admin user created! Username: admin, Password: password123' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// Error Handling Middleware
app.use((req, res, next) => {
    const error = new Error(`Not Found - ${req.originalUrl}`);
    res.status(404);
    next(error);
});

app.use((err, req, res, next) => {
    const statusCode = res.statusCode === 200 ? 500 : res.statusCode;
    res.status(statusCode);
    res.json({
        message: err.message,
        stack: process.env.NODE_ENV === 'production' ? null : err.stack,
    });
});

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
