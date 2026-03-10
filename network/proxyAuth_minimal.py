#!/usr/bin/env python3
import sys

while True:
    try:
        line = sys.stdin.readline()
        if not line:
            break
        line = line.strip()
        if line:
            # Always authenticate for testing
            print("OK", flush=True)
    except:
        print("ERR", flush=True)
