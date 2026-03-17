const BlockedWebsite = require('../models/BlockedWebsite');

// Squid sync is optional — only used when running legacy Squid proxy on Linux
// The Node.js proxy (proxy.js) gets the blocklist via /api/proxy/blocklist instead
let syncBlockedSites = null;
if (process.env.SQUID_ENABLED === 'true') {
    try {
        syncBlockedSites = require('../services/squidConfigSync').syncBlockedSites;
    } catch (e) {
        console.warn('[BlockedWebsite] Squid sync not available:', e.message);
    }
}

// @desc    Get all blocked websites
// @route   GET /api/blocked-websites
// @access  Private/Admin
const getBlockedWebsites = async (req, res) => {
    try {
        const websites = await BlockedWebsite.find({}).populate('addedBy', 'name username');
        res.json(websites);
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

// @desc    Add a blocked website
// @route   POST /api/blocked-websites
// @access  Private/Admin
const addBlockedWebsite = async (req, res) => {
    const { domain } = req.body;

    try {
        // Clean domain - remove protocol, www, trailing slashes
        let cleanDomain = domain.toLowerCase().trim();
        cleanDomain = cleanDomain.replace(/^(https?:\/\/)/, '');
        cleanDomain = cleanDomain.replace(/^www\./, '');
        cleanDomain = cleanDomain.replace(/\/.*$/, '');

        const existing = await BlockedWebsite.findOne({ domain: cleanDomain });

        if (existing) {
            return res.status(400).json({ message: 'Website already blocked' });
        }

        const website = await BlockedWebsite.create({
            domain: cleanDomain,
            addedBy: req.user._id
        });

        // Sync to Squid blocklist file (only if Squid is enabled)
        if (syncBlockedSites) {
            const syncResult = await syncBlockedSites();
            console.log(`[BlockedWebsite] Added ${cleanDomain}, sync result:`, syncResult);
        }

        res.status(201).json(website);
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

// @desc    Remove a blocked website
// @route   DELETE /api/blocked-websites/:id
// @access  Private/Admin
const removeBlockedWebsite = async (req, res) => {
    try {
        const website = await BlockedWebsite.findById(req.params.id);

        if (website) {
            const domain = website.domain;
            await BlockedWebsite.deleteOne({ _id: website._id });

            // Sync to Squid blocklist file (only if Squid is enabled)
            if (syncBlockedSites) {
                const syncResult = await syncBlockedSites();
                console.log(`[BlockedWebsite] Removed ${domain}, sync result:`, syncResult);
            }

            res.json({ message: 'Blocked website removed' });
        } else {
            res.status(404).json({ message: 'Website not found' });
        }
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

module.exports = {
    getBlockedWebsites,
    addBlockedWebsite,
    removeBlockedWebsite
};
