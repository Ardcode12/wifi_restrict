const express = require('express');
const router = express.Router();
const { proxyAuth, getProxyRole } = require('../controllers/proxyController');

// These routes are called by Squid helper scripts (no JWT auth needed)
// They should only be accessible from localhost in production
router.post('/auth', proxyAuth);
router.get('/role/:username', getProxyRole);

module.exports = router;
