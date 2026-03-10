const fs = require('fs');
const { execSync } = require('child_process');
const BlockedWebsite = require('../models/BlockedWebsite');

const BLOCKLIST_PATH = process.env.SQUID_BLOCKLIST_PATH || '/etc/squid/blocked_sites.txt';

/**
 * Sync blocked websites from MongoDB to Squid blocklist file
 * Called on startup and whenever admin adds/removes a blocked site
 */
const syncBlockedSites = async () => {
    try {
        // Fetch all blocked domains from database
        const websites = await BlockedWebsite.find({});
        const domains = websites.map(w => `.${w.domain}`); // Leading dot = include subdomains

        // Write to blocklist file
        const content = domains.join('\n') + '\n';
        fs.writeFileSync(BLOCKLIST_PATH, content, 'utf8');

        console.log(`[SquidSync] Wrote ${domains.length} domains to ${BLOCKLIST_PATH}`);

        // Reload Squid configuration
        reloadSquid();

        return { success: true, count: domains.length };
    } catch (error) {
        console.error('[SquidSync] Error syncing blocked sites:', error.message);
        return { success: false, error: error.message };
    }
};

/**
 * Reload Squid to apply new blocklist
 */
const reloadSquid = () => {
    try {
        execSync('sudo /usr/sbin/squid -k reconfigure', {
            timeout: 10000,
            stdio: 'pipe'
        });
        console.log('[SquidSync] Squid configuration reloaded');
    } catch (error) {
        // Don't crash if Squid is not running (development)
        console.warn('[SquidSync] Could not reload Squid:', error.message);
        console.warn('[SquidSync] This is OK if Squid is not running yet');
    }
};

/**
 * Initial sync on startup
 */
const initSync = async () => {
    console.log('[SquidSync] Running initial blocklist sync...');
    await syncBlockedSites();
};

module.exports = {
    syncBlockedSites,
    reloadSquid,
    initSync
};
