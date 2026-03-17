const mongoose = require('mongoose');

const logSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: false
    },
    username: {
        type: String // Store username directly from Squid logs
    },
    ipAddress: {
        type: String,
        required: true
    },
    domain: {
        type: String,
        required: true
    },
    url: {
        type: String
    },
    method: {
        type: String // GET, POST, CONNECT
    },
    statusCode: {
        type: Number // HTTP status code (200, 403, etc.)
    },
    status: {
        type: String,
        enum: ['allowed', 'blocked'],
        required: true
    },
    bytes: {
        type: Number,
        default: 0
    },
    contentType: {
        type: String
    },
    source: {
        type: String,
        enum: ['squid', 'manual', 'proxy'],
        default: 'proxy'
    }
}, { timestamps: true });

// Indexes for fast queries
logSchema.index({ createdAt: -1 });
logSchema.index({ user: 1, createdAt: -1 });
logSchema.index({ domain: 1 });
logSchema.index({ status: 1 });
logSchema.index({ username: 1 });

module.exports = mongoose.model('Log', logSchema);