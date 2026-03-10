const mongoose = require('mongoose');

const sessionSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
        unique: true // One active session per user
    },
    username: {
        type: String,
        required: true
    },
    ipAddress: {
        type: String,
        required: true
    },
    bytesUsed: {
        type: Number,
        default: 0
    },
    requestCount: {
        type: Number,
        default: 0
    },
    lastDomain: {
        type: String
    },
    isActive: {
        type: Boolean,
        default: true
    },
    connectedAt: {
        type: Date,
        default: Date.now
    },
    lastActivity: {
        type: Date,
        default: Date.now
    }
}, { timestamps: true });

// Index for cleanup queries
sessionSchema.index({ isActive: 1, lastActivity: 1 });

module.exports = mongoose.model('Session', sessionSchema);