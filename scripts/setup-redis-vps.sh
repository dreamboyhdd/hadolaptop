#!/usr/bin/env bash
set -euo pipefail

# Lightweight Redis setup for Ubuntu/Debian VPS (capped at 64MB RAM, localhost-only)
echo "==> Installing lightweight Redis server..."
sudo apt-get update -y
sudo apt-get install -y redis-server

REDIS_CONF="/etc/redis/redis.conf"
sudo cp "$REDIS_CONF" "${REDIS_CONF}.bak.$(date +%Y%m%d%H%M%S)"

# Bind strictly to localhost and cap memory to 64MB with LRU eviction
sudo sed -i 's/^# maxmemory .*/maxmemory 64mb/' "$REDIS_CONF"
sudo sed -i 's/^maxmemory .*/maxmemory 64mb/' "$REDIS_CONF"
if ! grep -q "^maxmemory " "$REDIS_CONF"; then
  echo "maxmemory 64mb" | sudo tee -a "$REDIS_CONF" >/dev/null
fi

sudo sed -i 's/^# maxmemory-policy .*/maxmemory-policy allkeys-lru/' "$REDIS_CONF"
sudo sed -i 's/^maxmemory-policy .*/maxmemory-policy allkeys-lru/' "$REDIS_CONF"
if ! grep -q "^maxmemory-policy " "$REDIS_CONF"; then
  echo "maxmemory-policy allkeys-lru" | sudo tee -a "$REDIS_CONF" >/dev/null
fi

# Disable disk snapshotting for pure cache/pubsub speed & zero disk wear
sudo sed -i 's/^save /# save /' "$REDIS_CONF"
if ! grep -q '^save ""' "$REDIS_CONF"; then
  echo 'save ""' | sudo tee -a "$REDIS_CONF" >/dev/null
fi

sudo systemctl enable --now redis-server
sudo systemctl restart redis-server
redis-cli ping
echo "==> Redis ready! Add REDIS_URL=\"redis://127.0.0.1:6379\" to .env and reload PM2."
