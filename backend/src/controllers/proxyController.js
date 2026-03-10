const User = require('../models/User');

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

module.exports = {
    proxyAuth,
    getProxyRole
};
