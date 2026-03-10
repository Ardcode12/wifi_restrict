#!/bin/bash

# ============================================
# WiFi Restrict System - Squid Proxy Setup
# Run: chmod +x setup.sh && sudo ./setup.sh
# ============================================

set -e

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

echo -e "${GREEN}"
echo "============================================"
echo " WiFi Restrict - Squid Proxy Setup"
echo "============================================"
echo -e "${NC}"

# Check root
if [ "$EUID" -ne 0 ]; then
    echo -e "${RED}Please run as root: sudo ./setup.sh${NC}"
    exit 1
fi

# Get the actual user (not root)
ACTUAL_USER=${SUDO_USER:-$USER}
echo -e "${YELLOW}Setting up for user: $ACTUAL_USER${NC}"

# Get project directory (parent of network/)
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
PROJECT_DIR="$(dirname "$SCRIPT_DIR")"
echo -e "${YELLOW}Project directory: $PROJECT_DIR${NC}"

# Find Node.js path
NODE_PATH=$(which node)
echo -e "${YELLOW}Node.js path: $NODE_PATH${NC}"

# ============================================
# 1. Install Squid
# ============================================
echo -e "\n${GREEN}[1/6] Installing Squid...${NC}"
apt update -y
apt install -y squid

# ============================================
# 2. Backup original config
# ============================================
echo -e "\n${GREEN}[2/6] Backing up original Squid config...${NC}"
if [ -f /etc/squid/squid.conf.original ]; then
    echo "Backup already exists, skipping."
else
    cp /etc/squid/squid.conf /etc/squid/squid.conf.original
    echo "Backup saved to /etc/squid/squid.conf.original"
fi

# ============================================
# 3. Create config from template
# ============================================
echo -e "\n${GREEN}[3/6] Creating Squid configuration...${NC}"

# Copy our squid.conf and replace placeholders
cp "$SCRIPT_DIR/squid.conf" /etc/squid/squid.conf
sed -i "s|__NODE_PATH__|$NODE_PATH|g" /etc/squid/squid.conf
sed -i "s|__PROJECT_DIR__|$PROJECT_DIR|g" /etc/squid/squid.conf

echo "Squid config written to /etc/squid/squid.conf"

# ============================================
# 4. Create blocklist file
# ============================================
echo -e "\n${GREEN}[4/6] Creating blocklist file...${NC}"
touch /etc/squid/blocked_sites.txt
chown proxy:proxy /etc/squid/blocked_sites.txt
chmod 644 /etc/squid/blocked_sites.txt
echo "Created /etc/squid/blocked_sites.txt"

# ============================================
# 5. Set permissions
# ============================================
echo -e "\n${GREEN}[5/6] Setting permissions...${NC}"

# Make helper scripts executable
chmod +x "$SCRIPT_DIR/proxyAuth.js"
chmod +x "$SCRIPT_DIR/proxyAcl.js"

# Allow proxy user to read helper scripts
chmod 755 "$SCRIPT_DIR"
chmod 644 "$SCRIPT_DIR/proxyAuth.js"
chmod 644 "$SCRIPT_DIR/proxyAcl.js"

# Allow the app user to reload squid without password
SUDOERS_LINE="$ACTUAL_USER ALL=(ALL) NOPASSWD: /usr/sbin/squid -k reconfigure"
SUDOERS_FILE="/etc/sudoers.d/wifi-restrict"

echo "$SUDOERS_LINE" > "$SUDOERS_FILE"
chmod 440 "$SUDOERS_FILE"
echo "Added sudoers rule for squid reconfigure"

# Ensure squid log directory exists and is readable
mkdir -p /var/log/squid
chown proxy:proxy /var/log/squid
chmod 755 /var/log/squid

# Allow app user to read squid logs
usermod -a -G proxy "$ACTUAL_USER" 2>/dev/null || true
chmod 644 /var/log/squid/access.log 2>/dev/null || true

# ============================================
# 6. Initialize and start Squid
# ============================================
echo -e "\n${GREEN}[6/6] Starting Squid...${NC}"

# Initialize cache directories
squid -z 2>/dev/null || true

# Test config
echo "Testing Squid configuration..."
squid -k parse 2>&1

# Restart Squid
systemctl enable squid
systemctl restart squid

# Wait and check status
sleep 2
if systemctl is-active --quiet squid; then
    echo -e "${GREEN}Squid is running!${NC}"
else
    echo -e "${RED}Squid failed to start. Check: sudo systemctl status squid${NC}"
    echo -e "${RED}Also check: sudo squid -k parse${NC}"
    exit 1
fi

# Make access.log readable
sleep 1
chmod 644 /var/log/squid/access.log 2>/dev/null || true

echo -e "\n${GREEN}============================================${NC}"
echo -e "${GREEN} Setup Complete!${NC}"
echo -e "${GREEN}============================================${NC}"
echo ""
echo " Squid Proxy running on: localhost:3128"
echo ""
echo " To test, set your browser proxy to:"
echo "   HTTP Proxy:  localhost"
echo "   Port:        3128"
echo "   HTTPS Proxy: localhost"
echo "   Port:        3128"
echo ""
echo " Browser will ask for username/password"
echo " Use credentials from your WiFi Restrict system"
echo ""
echo -e "${YELLOW} IMPORTANT: Start your backend first!${NC}"
echo " cd $PROJECT_DIR/backend && npm run dev"
echo ""