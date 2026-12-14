#!/usr/bin/env bash
set -euo pipefail

APP_DIR="${APP_DIR:-$(pwd)}"
BRANCH="${BRANCH:-main}"
PM2_APP_NAME="${PM2_APP_NAME:-hadolaptop}"

cd "$APP_DIR"

echo "==> [1/7] Backup SQLite database (neu co)..."
if [ -f "prisma/dev.db" ]; then
  mkdir -p prisma/backups
  cp prisma/dev.db "prisma/backups/dev.db.$(date +%Y%m%d_%H%M%S)"
  # Chi giu lai 10 ban backup gan nhat
  ls -1t prisma/backups/dev.db.* 2>/dev/null | tail -n +11 | xargs -r rm -f
fi

echo "==> [2/7] Dong bo code moi nhat tu nhanh $BRANCH..."
git fetch origin "$BRANCH"
git reset --hard "origin/$BRANCH"

echo "==> [3/7] Giai phong bo nho cho npm ci..."
# Stop the app while dependencies are installed and rebuilt to avoid competing
# with npm/Next.js for the VPS memory.
if command -v pm2 >/dev/null 2>&1; then
  pm2 stop "$PM2_APP_NAME" >/dev/null 2>&1 || true
fi

# Add a small swap file on low-memory VPSs. This prevents npm ci (exit 137)
# from being killed by the OOM killer while the existing node_modules are rebuilt.
if [ "$(awk '/SwapTotal:/ { print $2 }' /proc/meminfo)" -lt 1048576 ]; then
  if [ ! -f /swapfile_hadolaptop ]; then
    if [ "$(id -u)" -eq 0 ]; then
      fallocate -l 2G /swapfile_hadolaptop 2>/dev/null || dd if=/dev/zero of=/swapfile_hadolaptop bs=1M count=2048 status=none
      chmod 600 /swapfile_hadolaptop
      mkswap /swapfile_hadolaptop >/dev/null
    elif command -v sudo >/dev/null 2>&1 && sudo -n true 2>/dev/null; then
      sudo -n bash -c 'fallocate -l 2G /swapfile_hadolaptop 2>/dev/null || dd if=/dev/zero of=/swapfile_hadolaptop bs=1M count=2048 status=none; chmod 600 /swapfile_hadolaptop; mkswap /swapfile_hadolaptop >/dev/null'
    fi
  fi

  if [ -f /swapfile_hadolaptop ]; then
    if [ "$(id -u)" -eq 0 ]; then
      swapon /swapfile_hadolaptop 2>/dev/null || true
    else
      sudo -n swapon /swapfile_hadolaptop 2>/dev/null || true
    fi
  fi
fi

echo "==> [4/7] Cai dat dependencies..."
NODE_OPTIONS="--max-old-space-size=512" \
NPM_CONFIG_AUDIT=false \
NPM_CONFIG_FUND=false \
NPM_CONFIG_PROGRESS=false \
NPM_CONFIG_MAXSOCKETS=2 \
npm ci --prefer-offline --no-audit --no-fund
echo "==> [5/7] Cap nhat Prisma Client & schema..."
npx prisma generate
npx prisma db push

echo "==> [6/7] Xoa cache cu & Build Next.js production..."
rm -rf .next
NODE_OPTIONS="--max-old-space-size=1024" npm run build

echo "==> [7/7] Reload PM2 va cau hinh Nginx phuc vu /uploads..."
if pm2 describe "$PM2_APP_NAME" >/dev/null 2>&1; then
  pm2 reload "$PM2_APP_NAME" --update-env
else
  pm2 start npm --name "$PM2_APP_NAME" -- start
fi
pm2 save

APP_DIR="$APP_DIR" \
NGINX_SITE_CONF="${NGINX_SITE_CONF:-/etc/nginx/sites-enabled/hadolaptop}" \
NGINX_SERVER_NAME="${NGINX_SERVER_NAME:-hadolaptop.shop}" \
bash scripts/configure-nginx-uploads.sh

sleep 3
curl -fsS http://127.0.0.1:3000/api/health
echo ""
echo "==> Deploy hoan tat!"
