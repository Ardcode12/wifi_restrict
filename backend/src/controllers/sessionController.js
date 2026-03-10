const Session = require('../models/Session');

// @desc    Get all active sessions
// @route   GET /api/sessions
// @access  Private/Admin
const getActiveSessions = async (req, res) => {
    try {
        const sessions = await Session.find({ isActive: true })
            .populate('user', 'username name role')
            .sort({ lastActivity: -1 });

        res.json(sessions);
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

// @desc    Get all sessions (active + inactive)
// @route   GET /api/sessions/all
// @access  Private/Admin
const getAllSessions = async (req, res) => {
    try {
        const sessions = await Session.find({})
            .populate('user', 'username name role')
            .sort({ lastActivity: -1 })
            .limit(100);

        res.json(sessions);
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

// @desc    Disconnect a user session (mark inactive)
// @route   POST /api/sessions/:id/disconnect
// @access  Private/Admin
const disconnectSession = async (req, res) => {
    try {
        const session = await Session.findById(req.params.id);

        if (!session) {
            return res.status(404).json({ message: 'Session not found' });
        }

        session.isActive = false;
        await session.save();

        res.json({ message: 'User disconnected', session });
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

// @desc    Get session statistics
// @route   GET /api/sessions/stats
// @access  Private/Admin
const getSessionStats = async (req, res) => {
    try {
        const activeCount = await Session.countDocuments({ isActive: true });

        const totalBandwidth = await Session.aggregate([
            { $match: { isActive: true } },
            { $group: { _id: null, totalBytes: { $sum: '$bytesUsed' }, totalRequests: { $sum: '$requestCount' } } }
        ]);

        res.json({
            activeSessions: activeCount,
            totalBandwidth: totalBandwidth[0]?.totalBytes || 0,
            totalRequests: totalBandwidth[0]?.totalRequests || 0
        });
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

module.exports = {
    getActiveSessions,
    getAllSessions,
    disconnectSession,
    getSessionStats
};
