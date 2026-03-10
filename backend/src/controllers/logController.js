const Log = require('../models/Log');

// Background/resource domain patterns to exclude when showing main sites only
const BACKGROUND_DOMAIN_PATTERNS = [
    // Browser internals & services
    /\.mozilla\.com$/i,
    /\.mozilla\.org$/i,
    /\.mozilla\.net$/i,
    /\.firefox\.com$/i,
    /\.mozgcp\.net$/i,
    // CDN & static assets
    /\.gstatic\.com$/i,
    /\.googleapis\.com$/i,
    /static\.licdn\.com$/i,
    /media\.licdn\.com$/i,
    /\.cloudfront\.net$/i,
    /\.akamaized\.net$/i,
    /\.akamai\.net$/i,
    /\.fastly\.net$/i,
    /\.fastly-edge\.com$/i,
    /cdn\./i,
    /static\./i,
    /\.ytimg\.com$/i,
    /\.ggpht\.com$/i,
    // Video streaming CDN
    /\.googlevideo\.com$/i,
    // Tracking, telemetry, analytics
    /\.protechts\.net$/i,
    /\.googletagmanager\.com$/i,
    /\.google-analytics\.com$/i,
    /\.googleadservices\.com$/i,
    /\.doubleclick\.net$/i,
    /\.googlesyndication\.com$/i,
    /\.demdex\.net$/i,
    /\.omtrdc\.net$/i,
    /\.scorecardresearch\.com$/i,
    /analytics\./i,
    /telemetry\./i,
    /tracking\./i,
    /collector\./i,
    // Ads
    /^ads\./i,
    /^ad\./i,
    /ogads-pa\./i,
    // Auth endpoints
    /^accounts\.google\.com$/i,
    /^edge-auth\./i,
    // Google background services
    /\.clients\d*\.google\.com$/i,
    /\.withgoogle\.com$/i,
    /^play\.google\.com$/i,
    // Other background services
    /^push\.services\./i,
    /^detectportal\./i,
    /^platform\.linkedin\.com$/i,
    /^ponf\.linkedin\.com$/i,
    /^fonts\./i,
    /^pixel\./i,
    /^connect\./i,
    /^graph\.facebook\.com$/i,
    /^gateway\.facebook\.com$/i,
    /^edge-chat\.facebook\.com$/i,
    /^scontent/i,
    /^fbcdn\./i,
    /\.fbcdn\.net$/i,
];

/**
 * Check if a domain is a background/resource domain
 */
function isBackgroundDomain(domain) {
    return BACKGROUND_DOMAIN_PATTERNS.some(pattern => pattern.test(domain));
}

// @desc    Get logs with optional filtering
// @route   GET /api/logs
// @access  Private/Admin
const getLogs = async (req, res) => {
    try {
        const { user, username, domain, status, startDate, endDate, page, limit, mainOnly } = req.query;

        let query = {};

        if (user) query.user = user;
        if (username) query.username = username;
        if (domain) query.domain = { $regex: domain, $options: 'i' };
        if (status) query.status = status;

        if (startDate || endDate) {
            query.createdAt = {};
            if (startDate) query.createdAt.$gte = new Date(startDate);
            if (endDate) query.createdAt.$lte = new Date(endDate);
        }

        // Filter out background/resource domains when mainOnly is enabled
        if (mainOnly === 'true') {
            const regexPatterns = BACKGROUND_DOMAIN_PATTERNS.map(p => p.source);
            query.domain = {
                ...query.domain,
                $not: { $regex: regexPatterns.join('|'), $options: 'i' }
            };
        }

        // Pagination
        const pageNum = parseInt(page) || 1;
        const limitNum = parseInt(limit) || 200;
        const skip = (pageNum - 1) * limitNum;

        const [logs, total] = await Promise.all([
            Log.find(query)
                .populate('user', 'username name role')
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(limitNum),
            Log.countDocuments(query)
        ]);

        res.json({
            logs,
            total,
            page: pageNum,
            totalPages: Math.ceil(total / limitNum)
        });
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

// @desc    Get dashboard statistics
// @route   GET /api/logs/stats
// @access  Private/Admin
const getStats = async (req, res) => {
    try {
        const User = require('../models/User');
        const BlockedWebsite = require('../models/BlockedWebsite');
        const Session = require('../models/Session');

        // User counts
        const totalUsers = await User.countDocuments();
        const activeUsersCount = await User.countDocuments({ isActive: true });
        const normalUsersCount = await User.countDocuments({ role: 'normal' });
        const proUsersCount = await User.countDocuments({ role: 'pro' });

        // Log counts
        const totalLogs = await Log.countDocuments();
        const blockedLogs = await Log.countDocuments({ status: 'blocked' });

        // Today's stats
        const todayStart = new Date();
        todayStart.setHours(0, 0, 0, 0);

        const todayLogs = await Log.countDocuments({ createdAt: { $gte: todayStart } });
        const todayBlocked = await Log.countDocuments({ createdAt: { $gte: todayStart }, status: 'blocked' });

        // Today's bandwidth
        const todayBandwidth = await Log.aggregate([
            { $match: { createdAt: { $gte: todayStart } } },
            { $group: { _id: null, totalBytes: { $sum: '$bytes' } } }
        ]);

        // Active sessions
        const activeSessions = await Session.countDocuments({ isActive: true });

        const totalBlockedWebsites = await BlockedWebsite.countDocuments();

        // Recent logs
        const recentLogs = await Log.find({})
            .populate('user', 'username name')
            .sort({ createdAt: -1 })
            .limit(10);

        // Top domains today
        const topDomains = await Log.aggregate([
            { $match: { createdAt: { $gte: todayStart } } },
            { $group: { _id: '$domain', count: { $sum: 1 }, bytes: { $sum: '$bytes' } } },
            { $sort: { count: -1 } },
            { $limit: 10 }
        ]);

        res.json({
            users: {
                total: totalUsers,
                active: activeUsersCount,
                normal: normalUsersCount,
                pro: proUsersCount
            },
            logs: {
                total: totalLogs,
                blocked: blockedLogs
            },
            today: {
                requests: todayLogs,
                blocked: todayBlocked,
                bandwidth: todayBandwidth[0]?.totalBytes || 0
            },
            activeSessions,
            blockedWebsites: totalBlockedWebsites,
            recentActivity: recentLogs,
            topDomains
        });
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

module.exports = {
    getLogs,
    getStats
};
