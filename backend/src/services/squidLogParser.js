const fs = require('fs');
const Log = require('../models/Log');
const Session = require('../models/Session');
const User = require('../models/User');

const LOG_PATH = process.env.SQUID_LOG_PATH || '/var/log/squid/access.log';
const SESSION_TIMEOUT = (parseInt(process.env.SESSION_TIMEOUT_MINUTES) || 15) * 60 * 1000;

// Cache username -> userId mapping to reduce DB lookups
const userCache = new Map();
const USER_CACHE_TTL = 5 * 60 * 1000; // 5 minutes

/**
 * Get user from cache or database
 */
async function getUser(username) {
    if (!username || username === '-') return null;

    const cached = userCache.get(username);
    if (cached && Date.now() - cached.time < USER_CACHE_TTL) {
        return cached.user;
    }

    try {
        const user = await User.findOne({ username }).select('_id username role isActive').lean();
        if (user) {
            userCache.set(username, { user, time: Date.now() });
        }
        return user;
    } catch {
        return null;
    }
}

/**
 * Parse a single Squid access log line
 * Format: timestamp elapsed clientIP squidCode/httpStatus bytes method URL username peerStatus contentType
 */
function parseLogLine(line) {
    const parts = line.trim().split(/\s+/);
    if (parts.length < 10) return null;

    try {
        const timestamp = new Date(parseFloat(parts[0]) * 1000);
        const clientIp = parts[2];
        const codeStatus = parts[3]; // e.g. "TCP_MISS/200" or "TCP_DENIED/403"
        const bytes = parseInt(parts[4]) || 0;
        const method = parts[5];
        const rawUrl = parts[6];
        const username = parts[7];
        const contentType = parts[9] || '-';

        // Parse HTTP status code
        const statusMatch = codeStatus.match(/\/(\d+)/);
        const httpStatus = statusMatch ? parseInt(statusMatch[1]) : 0;

        // Determine if blocked
        const squidCode = codeStatus.split('/')[0];
        const isBlocked = squidCode === 'TCP_DENIED' || httpStatus === 403;

        // Parse domain and URL
        let domain, url;
        if (method === 'CONNECT') {
            // HTTPS: rawUrl is "hostname:port"
            domain = rawUrl.split(':')[0];
            url = `https://${domain}/`;
        } else {
            // HTTP: rawUrl is full URL
            try {
                const urlObj = new URL(rawUrl);
                domain = urlObj.hostname;
                url = rawUrl;
            } catch {
                domain = rawUrl;
                url = rawUrl;
            }
        }

        return {
            timestamp,
            clientIp,
            httpStatus,
            bytes,
            method,
            url,
            domain,
            username: username === '-' ? null : username,
            isBlocked,
            contentType: contentType === '-' ? null : contentType
        };
    } catch {
        return null;
    }
}

/**
 * Process a parsed log entry - save to DB and update session
 */
async function processEntry(parsed) {
    try {
        const user = await getUser(parsed.username);

        // Save log entry
        await Log.create({
            user: user?._id || null,
            username: parsed.username,
            ipAddress: parsed.clientIp,
            domain: parsed.domain,
            url: parsed.url,
            method: parsed.method,
            statusCode: parsed.httpStatus,
            status: parsed.isBlocked ? 'blocked' : 'allowed',
            bytes: parsed.bytes,
            contentType: parsed.contentType,
            source: 'squid'
        });

        // Update session if user is identified
        if (user) {
            await Session.findOneAndUpdate(
                { user: user._id },
                {
                    $set: {
                        username: parsed.username,
                        ipAddress: parsed.clientIp,
                        lastDomain: parsed.domain,
                        isActive: true,
                        lastActivity: new Date()
                    },
                    $inc: {
                        bytesUsed: parsed.bytes,
                        requestCount: 1
                    },
                    $setOnInsert: {
                        connectedAt: new Date()
                    }
                },
                { upsert: true, new: true }
            );
        }
    } catch (error) {
        console.error('[LogParser] Error processing entry:', error.message);
    }
}

/**
 * File tailer - watches log file for new lines
 */
class LogTailer {
    constructor(filePath, onLine) {
        this.filePath = filePath;
        this.onLine = onLine;
        this.position = 0;
        this.buffer = '';
        this.interval = null;
        this.running = false;
    }

    async start() {
        this.running = true;
        console.log(`[LogParser] Waiting for log file: ${this.filePath}`);

        // Wait for file to exist
        while (this.running && !fs.existsSync(this.filePath)) {
            await new Promise(r => setTimeout(r, 3000));
        }

        if (!this.running) return;

        // Start from end of file (don't process old logs)
        try {
            const stat = fs.statSync(this.filePath);
            this.position = stat.size;
            console.log(`[LogParser] Tailing from position ${this.position}`);
        } catch {
            this.position = 0;
        }

        // Check for new data every second
        this.interval = setInterval(() => this.readNewData(), 1000);
        console.log('[LogParser] Started watching for new log entries');
    }

    readNewData() {
        try {
            const stat = fs.statSync(this.filePath);

            // File was truncated or rotated
            if (stat.size < this.position) {
                console.log('[LogParser] Log file rotated, resetting position');
                this.position = 0;
            }

            // No new data
            if (stat.size <= this.position) return;

            // Read new data
            const fd = fs.openSync(this.filePath, 'r');
            const readSize = stat.size - this.position;
            const buf = Buffer.alloc(readSize);
            fs.readSync(fd, buf, 0, readSize, this.position);
            fs.closeSync(fd);

            this.position = stat.size;

            // Process lines
            this.buffer += buf.toString('utf8');
            const lines = this.buffer.split('\n');
            this.buffer = lines.pop(); // Keep incomplete last line in buffer

            for (const line of lines) {
                if (line.trim()) {
                    this.onLine(line.trim());
                }
            }
        } catch (error) {
            // File might not exist momentarily during rotation
            if (error.code !== 'ENOENT') {
                console.error('[LogParser] Read error:', error.message);
            }
        }
    }

    stop() {
        this.running = false;
        if (this.interval) {
            clearInterval(this.interval);
            this.interval = null;
        }
        console.log('[LogParser] Stopped');
    }
}

/**
 * Session cleanup - mark stale sessions as inactive
 */
function startSessionCleanup() {
    setInterval(async () => {
        try {
            const cutoff = new Date(Date.now() - SESSION_TIMEOUT);
            const result = await Session.updateMany(
                { isActive: true, lastActivity: { $lt: cutoff } },
                { $set: { isActive: false } }
            );
            if (result.modifiedCount > 0) {
                console.log(`[SessionCleanup] Marked ${result.modifiedCount} sessions as inactive`);
            }
        } catch (error) {
            console.error('[SessionCleanup] Error:', error.message);
        }
    }, 60000); // Run every minute
}

/**
 * Main entry point - start the log parser
 */
function startLogParser() {
    const enabled = process.env.SQUID_ENABLED === 'true';

    if (!enabled) {
        console.log('[LogParser] Squid integration disabled (SQUID_ENABLED != true)');
        return;
    }

    console.log('[LogParser] Starting Squid log parser...');

    const tailer = new LogTailer(LOG_PATH, async (line) => {
        const parsed = parseLogLine(line);
        if (parsed) {
            await processEntry(parsed);
        }
    });

    tailer.start();
    startSessionCleanup();

    // Handle graceful shutdown
    process.on('SIGINT', () => tailer.stop());
    process.on('SIGTERM', () => tailer.stop());
}

module.exports = { startLogParser };
