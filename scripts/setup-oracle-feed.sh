#!/usr/bin/env bash
# ==============================================================================
# Senzu Command Deck — Oracle Cloud / Linux Feed Server Setup Script
# ==============================================================================
# Run this on your Oracle Cloud Compute Instance (Ubuntu, Oracle Linux, Debian):
#
#   sudo bash scripts/setup-oracle-feed.sh
#
# It installs Node.js (v20 LTS), sets up a dedicated systemd service,
# opens firewall port 43880, and runs oracle-feed-server.mjs in the background.
# ==============================================================================

set -euo pipefail

PORT="${SENZU_PORT:-43880}"
INSTALL_DIR="/opt/senzu-intel"
SERVICE_NAME="senzu-intel.service"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
APP_ROOT="$(cd "${SCRIPT_DIR}/.." && pwd)"

echo "=== Senzu Command Deck: Oracle Cloud Feed Server Setup ==="

# 1. Check Root
if [[ $EUID -ne 0 ]]; then
  echo "[-] Please run as root (or via sudo): sudo bash $0"
  exit 1
fi

# 2. Install Node.js 20+ if not installed
if ! command -v node >/dev/null 2>&1; then
  echo "[+] Installing Node.js 20 LTS..."
  if command -v apt-get >/dev/null 2>&1; then
    curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
    apt-get install -y nodejs
  elif command -v dnf >/dev/null 2>&1; then
    dnf module enable -y nodejs:20
    dnf install -y nodejs
  elif command -v yum >/dev/null 2>&1; then
    curl -fsSL https://rpm.nodesource.com/setup_20.x | bash -
    yum install -y nodejs
  fi
fi

echo "[+] Node.js version: $(node -v)"

# 3. Create install dir and copy scraper & feed server
echo "[+] Copying feed server files to ${INSTALL_DIR}..."
mkdir -p "${INSTALL_DIR}" "${INSTALL_DIR}/data"

cp "${SCRIPT_DIR}/oracle-feed-server.mjs" "${INSTALL_DIR}/"
cp "${SCRIPT_DIR}/intel-scraper.mjs" "${INSTALL_DIR}/"
chmod +x "${INSTALL_DIR}/oracle-feed-server.mjs"

# 4. Open Port 43880 in firewall
echo "[+] Configuring Linux firewall for port ${PORT}..."
if command -v ufw >/dev/null 2>&1 && ufw status | grep -q "Status: active"; then
  ufw allow "${PORT}/tcp" comment "Senzu Intel Feed Server"
elif command -v firewall-cmd >/dev/null 2>&1 && systemctl is-active --quiet firewalld; then
  firewall-cmd --permanent --add-port="${PORT}/tcp"
  firewall-cmd --reload
elif command -v iptables >/dev/null 2>&1; then
  iptables -I INPUT -p tcp --dport "${PORT}" -j ACCEPT || true
fi

# Note for Oracle Cloud Network Security Groups:
echo ""
echo "[i] NOTE FOR ORACLE CLOUD USERS:"
echo "    Remember to also allow Ingress Port ${PORT} in your"
echo "    OCI VCN Security List / Network Security Group (NSG) in the Oracle Console:"
echo "    Virtual Cloud Networks -> Ingress Rules -> Add Rule -> Source CIDR: 0.0.0.0/0 -> Protocol: TCP -> Destination Port: ${PORT}"
echo ""

# 5. Create systemd unit
echo "[+] Creating systemd service: /etc/systemd/system/${SERVICE_NAME}..."
cat <<EOF > "/etc/systemd/system/${SERVICE_NAME}"
[Unit]
Description=Senzu Command Deck Dokkan Live Intel Feed Server
After=network.target

[Service]
Type=simple
User=root
WorkingDirectory=${INSTALL_DIR}
Environment="PORT=${PORT}"
Environment="SENZU_PORT=${PORT}"
Environment="SENZU_DATA_DIR=${INSTALL_DIR}/data"
ExecStart=$(command -v node) ${INSTALL_DIR}/oracle-feed-server.mjs
Restart=always
RestartSec=10
StandardOutput=journal
StandardError=journal

[Install]
WantedBy=multi-user.target
EOF

# 6. Reload & start service
systemctl daemon-reload
systemctl enable "${SERVICE_NAME}"
systemctl restart "${SERVICE_NAME}"

echo ""
echo "=== Setup Complete! ==="
echo "Senzu Intel Feed Server is running at http://<your-oracle-ip>:${PORT}"
echo "Endpoints:"
echo "  - Health : http://<your-oracle-ip>:${PORT}/api/intel/health"
echo "  - Feed   : http://<your-oracle-ip>:${PORT}/api/intel/feed?region=global"
echo ""
echo "Check service status with: systemctl status ${SERVICE_NAME}"
echo "View live server logs with: journalctl -u ${SERVICE_NAME} -f"
