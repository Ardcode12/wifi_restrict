#!/usr/bin/env node

const http = require('http');

const BACKEND_HOST = 'localhost';
const BACKEND_PORT = 5000;

// Keep process alive
setInterval(() => {}, 1000000);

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
    const spaceIndex = line.indexOf(' ');
    if (spaceIndex === -1) {
        console.log('ERR');
        return;
    }

    const username = line.substring(0, spaceIndex);
    const password = line.substring(spaceIndex + 1);

    const postData = JSON.stringify({ username, password });

    const req = http.request({
        hostname: BACKEND_HOST,
        port: BACKEND_PORT,
        path: '/api/proxy/auth',
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Content-Length': Buffer.byteLength(postData)
        },
        timeout: 5000
    }, (res) => {
        let body = '';
        res.on('data', (chunk) => body += chunk);
        res.on('end', () => {
            if (res.statusCode === 200) {
                console.log('OK');
            } else {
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

    req.write(postData);
    req.end();
}

process.stdin.resume();