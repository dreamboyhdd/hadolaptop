#!/usr/bin/env bash
set -euo pipefail

APP_DIR="${APP_DIR:-$(pwd)}"
BRANCH="${BRANCH:-main}"
PM2_APP_NAME="${PM2_APP_NAME:-hadolaptop}"

cd "$APP_DIR"

echo "==> [1/6] Backup SQLite database (neu co)..."
if [ -f "prisma/dev.db" ]; then
  mkdir -p prisma/backups
  cp prisma/dev.db "prisma/backups/dev.db.$(date +%Y%m%d_%H%M%S)"
  # Chi giu lai 10 ban backup gan nhat
  ls -1t prisma/backups/dev.db.* 2>/dev/null | tail -n +11 | xargs -r rm -f
fi

echo "==> [2/6] Dong bo code moi nhat tu nhanh $BRANCH..."
git fetch origin "$BRANCH"
git reset --hard "origin/$BRANCH"

echo "==> [3/6] Cai dat dependencies..."
npm ci --prefer-offline

echo "==> [4/6] Cap nhat Prisma Client & schema..."
npx prisma generate
npx prisma db push

echo "==> [5/6] Build Next.js production..."
npm run build

echo "==> [6/7] Reload PM2..."
if pm2 describe "$PM2_APP_NAME" >/dev/null 2>&1; then
  pm2 reload "$PM2_APP_NAME" --update-env
else
  pm2 start npm --name "$PM2_APP_NAME" -- start
fi
pm2 save

echo "==> [7/7] Cau hinh Nginx phuc vu /uploads..."
APP_DIR="$APP_DIR" \
NGINX_SITE_CONF="${NGINX_SITE_CONF:-/etc/nginx/sites-enabled/hadolaptop}" \
NGINX_SERVER_NAME="${NGINX_SERVER_NAME:-hadolaptop.shop}" \
bash scripts/configure-nginx-uploads.sh

sleep 3
curl -fsS http://127.0.0.1:3000/api/health
echo ""
echo "==> Deploy hoan tat!"
