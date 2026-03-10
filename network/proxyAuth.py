#!/usr/bin/env python3
import sys
import requests
import logging

logging.basicConfig(
    filename='/var/log/squid/proxyAuth.log',
    level=logging.DEBUG,
    format='%(asctime)s - %(message)s'
)

BACKEND_URL = 'http://localhost:5000/api/proxy/auth'

while True:
    try:
        line = sys.stdin.readline().strip()
        if not line:
            break
        
        logging.debug(f"Received: {line}")
        username, password = line.split()
        
        try:
            response = requests.post(
                BACKEND_URL,
                json={'username': username, 'password': password},
                timeout=5
            )
            
            # Check for "ok": true instead of "authenticated"
            if response.status_code == 200 and response.json().get('ok'):
                result = "OK"
            else:
                result = "ERR"
        except Exception as e:
            logging.error(f"Backend error: {e}")
            result = "ERR"
        
        print(result, flush=True)
        logging.debug(f"Sent: {result}")
        
    except Exception as e:
        logging.error(f"Error: {e}")
        print("ERR", flush=True)
