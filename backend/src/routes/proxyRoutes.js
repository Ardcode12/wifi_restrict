const express = require('express');
const router = express.Router();
const { proxyAuth, getProxyRole, saveProxyLog, getProxyBlocklist, upsertProxySession } = require('../controllers/proxyController');

// These routes are called by Squid helper scripts (proxyAuth.js, proxyAcl.js)
// They should only be accessible from localhost in production
router.post('/auth', proxyAuth);
router.get('/role/:username', getProxyRole);
router.post('/log', saveProxyLog);
router.get('/blocklist', getProxyBlocklist);
router.post('/session', upsertProxySession);

module.exports = router;
