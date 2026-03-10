const express = require('express');
const router = express.Router();
const {
    getBlockedWebsites,
    addBlockedWebsite,
    removeBlockedWebsite
} = require('../controllers/blockedWebsiteController');
const { protect, admin } = require('../middleware/authMiddleware');

router.route('/')
    .get(protect, admin, getBlockedWebsites)
    .post(protect, admin, addBlockedWebsite);

router.route('/:id')
    .delete(protect, admin, removeBlockedWebsite);

module.exports = router;
