#!/usr/bin/env python3
import sys

while True:
    try:
        line = sys.stdin.readline()
        if not line:
            break
        if line.strip():
            print("OK", flush=True)
    except:
        print("ERR", flush=True)
