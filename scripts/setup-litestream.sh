#!/usr/bin/env bash
set -euo pipefail

# Install & configure Litestream as a systemd daemon on Ubuntu/Debian VPS
# Streams prisma/dev.db continuously to Cloudflare R2 (requires R2_* vars in .env).

APP_DIR="${APP_DIR:-/var/www/hadolaptop}"
LITESTREAM_VERSION="${LITESTREAM_VERSION:-0.3.13}"

if ! command -v litestream >/dev/null 2>&1; then
  echo "==> Installing Litestream v${LITESTREAM_VERSION}..."
  TMP_DEB="/tmp/litestream-${LITESTREAM_VERSION}-linux-amd64.deb"
  curl -fsSL "https://github.com/benbjohnson/litestream/releases/download/v${LITESTREAM_VERSION}/litestream-v${LITESTREAM_VERSION}-linux-amd64.deb" -o "$TMP_DEB"
  sudo dpkg -i "$TMP_DEB"
  rm -f "$TMP_DEB"
fi

echo "==> Writing /etc/systemd/system/litestream-hadolaptop.service..."
sudo tee /etc/systemd/system/litestream-hadolaptop.service >/dev/null <<EOF
[Unit]
Description=Litestream SQLite Replication for Hado Laptop
After=network-online.target
Wants=network-online.target

[Service]
Type=simple
WorkingDirectory=${APP_DIR}
EnvironmentFile=${APP_DIR}/.env
Environment=APP_DIR=${APP_DIR}
ExecStart=/usr/bin/litestream replicate -config ${APP_DIR}/scripts/litestream.yml
Restart=always
RestartSec=5

[Install]
WantedBy=multi-user.target
EOF

sudo systemctl daemon-reload
sudo systemctl enable --now litestream-hadolaptop.service
sudo systemctl status litestream-hadolaptop.service --no-pager || true
echo "==> Litestream continuous SQLite -> R2 backup is active!"
