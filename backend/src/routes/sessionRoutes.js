const express = require('express');
const router = express.Router();
const {
    getActiveSessions,
    getAllSessions,
    disconnectSession,
    getSessionStats
} = require('../controllers/sessionController');
const { protect, admin } = require('../middleware/authMiddleware');

router.get('/', protect, admin, getActiveSessions);
router.get('/all', protect, admin, getAllSessions);
router.get('/stats', protect, admin, getSessionStats);
router.post('/:id/disconnect', protect, admin, disconnectSession);

module.exports = router;
