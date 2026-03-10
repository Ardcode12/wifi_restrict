#!/usr/bin/env python3
import sys
import logging

logging.basicConfig(
    filename='/var/log/squid/proxyAcl.log',
    level=logging.DEBUG,
    format='%(asctime)s - %(message)s'
)

while True:
    try:
        line = sys.stdin.readline().strip()
        if not line:
            break
        
        logging.debug(f"Received: {line}")
        
        # For now, allow all authenticated users
        # The line format is: username role_to_check
        # We just return OK for everyone
        result = "OK"
        
        print(result, flush=True)
        logging.debug(f"Sent: {result}")
        
    except Exception as e:
        logging.error(f"Error: {e}")
        print("ERR", flush=True)
