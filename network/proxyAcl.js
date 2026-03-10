#!/usr/bin/env node

const http = require('http');

const BACKEND_HOST = 'localhost';
const BACKEND_PORT = 5000;

// Keep process alive
setInterval(() => {}, 1000000);

const cache = new Map();
const CACHE_TTL = 60000;

let buffer = '';

process.stdin.setEncoding('utf8');

process.stdin.on('data', (chunk) => {
    buffer += chunk;
    let lines = buffer.split('\n');
    buffer = lines.pop() || '';

    lines.forEach((line) => {
        if (!line.trim()) return;
        handleLine(line.trim());
    });
});

function handleLine(line) {
    const parts = line.split(' ');
    if (parts.length < 2) {
        console.log('ERR');
        return;
    }

    const username = parts[0];
    const requestedRole = parts[1];

    const cached = cache.get(username);
    if (cached && Date.now() - cached.time < CACHE_TTL) {
        if (cached.role === requestedRole) {
            console.log('OK');
        } else {
            console.log('ERR');
        }
        return;
    }

    const req = http.request({
        hostname: BACKEND_HOST,
        port: BACKEND_PORT,
        path: `/api/proxy/role/${encodeURIComponent(username)}`,
        method: 'GET',
        timeout: 5000
    }, (res) => {
        let body = '';
        res.on('data', (chunk) => body += chunk);
        res.on('end', () => {
            try {
                const data = JSON.parse(body);
                const userRole = data.role;
                cache.set(username, { role: userRole, time: Date.now() });

                if (userRole === requestedRole) {
                    console.log('OK');
                } else {
                    console.log('ERR');
                }
            } catch {
                console.log('ERR');
            }
        });
    });

    req.on('error', () => {
        console.log('ERR');
    });

    req.on('timeout', () => {
        req.destroy();
        console.log('ERR');
    });

    req.end();
}

process.stdin.resume();