const express = require('express');
const router = express.Router();
const { getLogs, getStats } = require('../controllers/logController');
const { protect, admin } = require('../middleware/authMiddleware');

router.route('/')
    .get(protect, admin, getLogs);

router.route('/stats')
    .get(protect, admin, getStats);

module.exports = router;
