const mongoose = require('mongoose');

const blockedWebsiteSchema = new mongoose.Schema({
    domain: {
        type: String,
        required: true,
        unique: true,
        trim: true,
        lowercase: true
    },
    addedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    }
}, { timestamps: true });

module.exports = mongoose.model('BlockedWebsite', blockedWebsiteSchema);
