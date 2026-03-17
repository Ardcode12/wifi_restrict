const User = require('../models/User');
const Log = require('../models/Log');
const BlockedWebsite = require('../models/BlockedWebsite');
const Session = require('../models/Session');

// @desc    Validate proxy credentials (called by Squid auth helper)
// @route   POST /api/proxy/auth
// @access  Public (only called from localhost by Squid)
const proxyAuth = async (req, res) => {
    const { username, password } = req.body;

    if (!username || !password) {
        return res.status(401).json({ ok: false });
    }

    try {
        const user = await User.findOne({ username });

        if (!user) {
            return res.status(401).json({ ok: false, message: 'User not found' });
        }

        if (!user.isActive) {
            return res.status(401).json({ ok: false, message: 'Account disabled' });
        }

        const isMatch = await user.matchPassword(password);
        if (!isMatch) {
            return res.status(401).json({ ok: false, message: 'Wrong password' });
        }

        return res.status(200).json({ ok: true, role: user.role });
    } catch (error) {
        console.error('[ProxyAuth] Error:', error.message);
        return res.status(500).json({ ok: false });
    }
};

// @desc    Get user role (called by Squid ACL helper)
// @route   GET /api/proxy/role/:username
// @access  Public (only called from localhost by Squid)
const getProxyRole = async (req, res) => {
    const { username } = req.params;

    try {
        const user = await User.findOne({ username }).select('role isActive').lean();

        if (!user) {
            return res.status(404).json({ role: 'blocked' });
        }

        if (!user.isActive) {
            return res.json({ role: 'blocked' });
        }

        return res.json({ role: user.role });
    } catch (error) {
        console.error('[ProxyRole] Error:', error.message);
        return res.status(500).json({ role: 'blocked' });
    }
};

// @desc    Save a proxy access log entry (called by Squid log parser)
// @route   POST /api/proxy/log
// @access  Public (only called from localhost by Squid)
const saveProxyLog = async (req, res) => {
    try {
        const { username, ipAddress, domain, url, method, statusCode, status, bytes } = req.body;

        if (!ipAddress || !domain || !status) {
            return res.status(400).json({ ok: false, message: 'Missing required fields' });
        }

        // Look up user ObjectId from username (optional, non-blocking)
        let userId = null;
        if (username) {
            const user = await User.findOne({ username }).select('_id').lean();
            if (user) userId = user._id;
        }

        const log = new Log({
            user: userId,
            username,
            ipAddress,
            domain,
            url,
            method,
            statusCode,
            status,
            bytes: bytes || 0,
            source: 'proxy'
        });

        await log.save();
        return res.status(201).json({ ok: true });
    } catch (error) {
        console.error('[ProxyLog] Error:', error.message);
        return res.status(500).json({ ok: false });
    }
};

// @desc    Get the live blocklist (called by Squid ACL helper)
// @route   GET /api/proxy/blocklist
// @access  Public (only called from localhost by Squid)
const getProxyBlocklist = async (req, res) => {
    try {
        const sites = await BlockedWebsite.find({}).select('domain -_id').lean();
        const domains = sites.map(s => s.domain);
        return res.json({ domains });
    } catch (error) {
        console.error('[ProxyBlocklist] Error:', error.message);
        return res.status(500).json({ domains: [] });
    }
};

// @desc    Create or update a proxy session (called by Squid log parser)
// @route   POST /api/proxy/session
// @access  Public (only called from localhost by Squid)
const upsertProxySession = async (req, res) => {
    try {
        const { username, ipAddress, domain, bytes } = req.body;
        if (!username || !ipAddress) {
            return res.status(400).json({ ok: false });
        }

        const user = await User.findOne({ username }).select('_id').lean();
        if (!user) return res.status(404).json({ ok: false });

        await Session.findOneAndUpdate(
            { user: user._id },
            {
                $set:  { username, ipAddress, isActive: true, lastActivity: new Date(), lastDomain: domain },
                $inc:  { bytesUsed: bytes || 0, requestCount: 1 },
                $setOnInsert: { connectedAt: new Date() }
            },
            { upsert: true, new: true }
        );

        return res.status(200).json({ ok: true });
    } catch (error) {
        console.error('[ProxySession] Error:', error.message);
        return res.status(500).json({ ok: false });
    }
};

// Session cleanup is handled by squidLogParser.js (startSessionCleanup)

module.exports = {
    proxyAuth,
    getProxyRole,
    saveProxyLog,
    getProxyBlocklist,
    upsertProxySession
};
