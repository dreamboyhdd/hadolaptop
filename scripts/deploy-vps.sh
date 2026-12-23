#!/usr/bin/env bash
set -euo pipefail

APP_DIR="${APP_DIR:-$(pwd)}"
BRANCH="${BRANCH:-main}"
PM2_APP_NAME="${PM2_APP_NAME:-hadolaptop}"
PREBUILT_ARCHIVE="${PREBUILT_ARCHIVE:-}"
SKIP_GIT_SYNC="${SKIP_GIT_SYNC:-0}"

cd "$APP_DIR"

ensure_swap() {
  if [ "$(awk '/SwapTotal:/ { print $2 }' /proc/meminfo 2>/dev/null || echo 1048576)" -lt 1048576 ]; then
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
}

echo "==> [1/7] Backup SQLite database (neu co)..."
if [ -f "prisma/dev.db" ]; then
  mkdir -p prisma/backups
  cp prisma/dev.db "prisma/backups/dev.db.$(date +%Y%m%d_%H%M%S)"
  # Chi giu lai 10 ban backup gan nhat
  ls -1t prisma/backups/dev.db.* 2>/dev/null | tail -n +11 | xargs -r rm -f
fi

if [ "$SKIP_GIT_SYNC" != "1" ]; then
  echo "==> [2/7] Dong bo code moi nhat tu nhanh $BRANCH..."
  git fetch origin "$BRANCH"
  git reset --hard "origin/$BRANCH"
else
  echo "==> [2/7] Da dong bo code tu GitHub Actions, bo qua buoc git sync..."
fi

# Kiem tra xem package-lock.json co thay doi khong de tranh chay npm ci khong can thiet
CURRENT_LOCK_HASH="$(sha256sum package-lock.json | awk '{print $1}')"
SAVED_LOCK_HASH="$(cat .deploy-lock.sha256 2>/dev/null || true)"
CURRENT_SCHEMA_HASH="$(sha256sum prisma/schema.prisma | awk '{print $1}')"
SAVED_SCHEMA_HASH="$(cat .deploy-schema.sha256 2>/dev/null || true)"
PM2_WAS_STOPPED=0

if [ ! -d "node_modules" ] || [ "$CURRENT_LOCK_HASH" != "$SAVED_LOCK_HASH" ]; then
  echo "==> [3/7] package-lock.json thay doi — tam dung app va cai dat dependencies..."
  if command -v pm2 >/dev/null 2>&1; then
    pm2 stop "$PM2_APP_NAME" >/dev/null 2>&1 || true
    PM2_WAS_STOPPED=1
  fi
  ensure_swap
  NODE_OPTIONS="--max-old-space-size=512" \
  NPM_CONFIG_AUDIT=false \
  NPM_CONFIG_FUND=false \
  NPM_CONFIG_PROGRESS=false \
  NPM_CONFIG_MAXSOCKETS=2 \
  npm ci --prefer-offline --no-audit --no-fund
  echo "$CURRENT_LOCK_HASH" > .deploy-lock.sha256
  npx prisma generate
  echo "$CURRENT_SCHEMA_HASH" > .deploy-schema.sha256
else
  echo "==> [3/7] package-lock.json khong doi — bo qua npm ci (giu web chay lien tuc)!"
  if [ "$CURRENT_SCHEMA_HASH" != "$SAVED_SCHEMA_HASH" ]; then
    echo "    -> prisma/schema.prisma thay doi, cap nhat Prisma Client..."
    npx prisma generate
    echo "$CURRENT_SCHEMA_HASH" > .deploy-schema.sha256
  fi
fi

echo "==> [4/7] Dong bo schema SQLite (prisma db push)..."
npx prisma db push

echo "==> [5/7] Chuan bi ban build Next.js (.next)..."
USE_ATOMIC_SWAP=0
if [ -n "$PREBUILT_ARCHIVE" ] && [ -f "$PREBUILT_ARCHIVE" ]; then
  echo "    -> Phat hien goi prebuilt tu GitHub Actions: $PREBUILT_ARCHIVE"
  rm -rf .next-stage .next-new
  mkdir -p .next-stage
  tar -xzf "$PREBUILT_ARCHIVE" -C .next-stage
  if [ ! -d ".next-stage/.next" ]; then
    echo "ERROR: Goi prebuilt khong chua thu muc .next hop le!"
    rm -rf .next-stage "$PREBUILT_ARCHIVE"
    exit 1
  fi
  mv .next-stage/.next .next-new
  rm -rf .next-stage
  USE_ATOMIC_SWAP=1
else
  echo "    -> Khong co goi prebuilt, tien hanh build truc tiep tren VPS (fallback)..."
  if [ "$PM2_WAS_STOPPED" -eq 0 ] && command -v pm2 >/dev/null 2>&1; then
    pm2 stop "$PM2_APP_NAME" >/dev/null 2>&1 || true
    PM2_WAS_STOPPED=1
  fi
  ensure_swap
  rm -rf .next
  NODE_OPTIONS="--max-old-space-size=1024" npm run build
fi

echo "==> [6/7] Hoan doi ban build & Reload PM2 (downtime ~2-3 giay)..."
if [ "$USE_ATOMIC_SWAP" -eq 1 ]; then
  rm -rf .next-old
  if [ -d ".next" ]; then
    mv .next .next-old
  fi
  mv .next-new .next
fi

if pm2 describe "$PM2_APP_NAME" >/dev/null 2>&1; then
  if [ "$PM2_WAS_STOPPED" -eq 1 ]; then
    pm2 restart "$PM2_APP_NAME" --update-env
  else
    pm2 reload "$PM2_APP_NAME" --update-env
  fi
else
  pm2 start npm --name "$PM2_APP_NAME" -- start
fi
pm2 save

echo "==> [7/7] Cau hinh Nginx /uploads & Healthcheck (tu dong rollback neu loi)..."
APP_DIR="$APP_DIR" \
NGINX_SITE_CONF="${NGINX_SITE_CONF:-/etc/nginx/sites-enabled/hadolaptop}" \
NGINX_SERVER_NAME="${NGINX_SERVER_NAME:-hadolaptop.shop}" \
bash scripts/configure-nginx-uploads.sh

HEALTH_OK=0
for i in 1 2 3 4 5; do
  sleep 2
  if curl -fsS http://127.0.0.1:3000/api/health >/dev/null 2>&1; then
    HEALTH_OK=1
    break
  fi
done

if [ "$HEALTH_OK" -ne 1 ]; then
  echo "ERROR: Healthcheck that bai sau khi reload!"
  if [ "$USE_ATOMIC_SWAP" -eq 1 ] && [ -d ".next-old" ]; then
    echo "==> Dang tu dong rollback ve ban .next-old..."
    rm -rf .next-failed
    mv .next .next-failed 2>/dev/null || true
    mv .next-old .next
    pm2 restart "$PM2_APP_NAME" --update-env || true
  fi
  exit 1
fi

rm -rf .next-old .next-failed "$PREBUILT_ARCHIVE" 2>/dev/null || true
curl -fsS http://127.0.0.1:3000/api/health
echo ""
echo "==> Deploy hoan tat (Near-Zero Downtime)!"
