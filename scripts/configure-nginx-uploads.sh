#!/usr/bin/env bash
set -euo pipefail

APP_DIR="${APP_DIR:-$(pwd)}"
NGINX_SITE_CONF="${NGINX_SITE_CONF:-/etc/nginx/sites-enabled/hadolaptop}"
NGINX_SERVER_NAME="${NGINX_SERVER_NAME:-hadolaptop.shop}"

APP_DIR="$(cd "$APP_DIR" && pwd -P)"
UPLOADS_DIR="$APP_DIR/public/uploads"

if [[ "$EUID" -ne 0 ]]; then
  if ! command -v sudo >/dev/null 2>&1; then
    echo "Nginx upload configuration requires root or passwordless sudo." >&2
    exit 1
  fi

  SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
  exec sudo -n env \
    APP_DIR="$APP_DIR" \
    NGINX_SITE_CONF="$NGINX_SITE_CONF" \
    NGINX_SERVER_NAME="$NGINX_SERVER_NAME" \
    bash "$SCRIPT_DIR/configure-nginx-uploads.sh"
fi

if ! command -v nginx >/dev/null 2>&1; then
  echo "Nginx is not installed or nginx is not on PATH." >&2
  exit 1
fi

if [[ ! -f "$NGINX_SITE_CONF" ]]; then
  echo "Nginx site config not found: $NGINX_SITE_CONF" >&2
  exit 1
fi

SITE_FILE="$(readlink -f -- "$NGINX_SITE_CONF")"
if [[ ! -f "$SITE_FILE" ]]; then
  echo "Could not resolve Nginx site config: $NGINX_SITE_CONF" >&2
  exit 1
fi

mkdir -p "$UPLOADS_DIR"

if ! command -v runuser >/dev/null 2>&1; then
  echo "runuser is required to verify Nginx upload directory permissions." >&2
  exit 1
fi

if ! runuser -u www-data -- test -x "$UPLOADS_DIR" ||
   ! runuser -u www-data -- test -r "$UPLOADS_DIR"; then
  echo "Nginx user www-data cannot read $UPLOADS_DIR; refusing to reload Nginx." >&2
  exit 1
fi

if ! runuser -u www-data -- find "$UPLOADS_DIR" -type f -print -quit >/dev/null; then
  echo "Nginx user www-data cannot traverse all directories under $UPLOADS_DIR." >&2
  exit 1
fi

if ! unreadable_file="$(runuser -u www-data -- find "$UPLOADS_DIR" -type f ! -readable -print -quit)"; then
  echo "Could not verify uploaded file permissions under $UPLOADS_DIR." >&2
  exit 1
fi
if [[ -n "$unreadable_file" ]]; then
  echo "Nginx user www-data cannot read uploaded file: $unreadable_file" >&2
  exit 1
fi

BACKUP_DIR="/var/backups/hadolaptop-nginx"
mkdir -p "$BACKUP_DIR"
chmod 700 "$BACKUP_DIR"
BACKUP_FILE="$BACKUP_DIR/$(basename "$SITE_FILE").$(date +%Y%m%d%H%M%S).bak"
cp -a -- "$SITE_FILE" "$BACKUP_FILE"

if ! result="$(python3 - "$SITE_FILE" "$UPLOADS_DIR" "$NGINX_SERVER_NAME" <<'PY'
import os
import re
import stat
import sys
import tempfile
from pathlib import Path

config_path = Path(sys.argv[1])
uploads_dir = sys.argv[2]
server_name = sys.argv[3]

if any(char in uploads_dir for char in '\r\n";'):
    raise SystemExit("Unsafe character in uploads directory path.")

text = config_path.read_text(encoding="utf-8")
if not re.search(r"(?m)^\s*server_name\s+[^;]*\b" + re.escape(server_name) + r"\b[^;]*;", text):
    raise SystemExit(f"Server name {server_name!r} was not found in {config_path}.")
if not re.search(r"(?m)^\s*listen\s+443\s+ssl\b", text):
    raise SystemExit(f"No HTTPS server block found in {config_path}.")

begin_marker = "# BEGIN HADOLAPTOP MANAGED UPLOADS"
end_marker = "# END HADOLAPTOP MANAGED UPLOADS"
if text.count(begin_marker) != text.count(end_marker):
    raise SystemExit("Incomplete managed uploads block in Nginx config.")
if text.count(begin_marker) > 1:
    raise SystemExit("Multiple managed uploads blocks found in Nginx config.")

if begin_marker in text:
    begin = re.search(r"(?m)^[ \t]*" + re.escape(begin_marker) + r"[ \t]*\r?\n", text)
    end = re.search(r"(?m)^[ \t]*" + re.escape(end_marker) + r"[ \t]*(?:\r?\n|$)", text)
    if not begin or not end or end.start() < begin.start():
        raise SystemExit("Could not locate managed uploads block in Nginx config.")
    indent = re.match(r"[ \t]*", begin.group(0)).group(0)
    block_start, block_end = begin.start(), end.end()
    if text[block_end:block_end + 1] == "\n":
        block_end += 1
    prefix = text[:block_start]
    suffix = text[block_end:]
else:
    if re.search(r"(?m)^[ \t]*location\s+(?:\^~\s+)?/uploads/", text):
        raise SystemExit("An unmanaged /uploads/ location already exists; refusing to add a duplicate.")
    locations = list(re.finditer(r"(?m)^([ \t]*)location\s+/\s*\{[ \t]*$", text))
    if len(locations) != 1:
        raise SystemExit(f"Expected one location / block in {config_path}; found {len(locations)}.")
    location = locations[0]
    indent = location.group(1)
    block_start = block_end = location.start()
    prefix = text[:block_start]
    suffix = text[block_end:]

escaped_uploads_dir = uploads_dir.replace("\\", "\\\\").replace('"', '\\"')
inner_indent = indent + "    "
block = (
    f"{indent}{begin_marker}\n"
    f"{indent}location ^~ /uploads/ {{\n"
    f'{inner_indent}alias "{escaped_uploads_dir}/";\n'
    f"{inner_indent}autoindex off;\n"
    f"{inner_indent}expires 365d;\n"
    f'{inner_indent}add_header Cache-Control "public, max-age=31536000, immutable";\n'
    f"{indent}}}\n"
    f"{indent}{end_marker}\n"
)

updated = prefix + block + suffix
if updated == text:
    print("UNCHANGED")
    raise SystemExit(0)

original_stat = config_path.stat()
with tempfile.NamedTemporaryFile(
    mode="w", encoding="utf-8", dir=config_path.parent, delete=False
) as temp_file:
    temp_path = Path(temp_file.name)
    temp_file.write(updated)

os.chmod(temp_path, stat.S_IMODE(original_stat.st_mode))
if hasattr(os, "chown"):
    os.chown(temp_path, original_stat.st_uid, original_stat.st_gid)
os.replace(temp_path, config_path)
print("UPDATED")
PY
)"; then
  cp -a -- "$BACKUP_FILE" "$SITE_FILE"
  rm -f -- "$BACKUP_FILE"
  echo "Failed to update Nginx site config; original config restored." >&2
  exit 1
fi

if [[ "$result" == "UNCHANGED" ]]; then
  rm -f -- "$BACKUP_FILE"
  echo "Nginx /uploads/ alias is already configured."
  exit 0
fi

if ! nginx -t; then
  cp -a -- "$BACKUP_FILE" "$SITE_FILE"
  nginx -t
  echo "Nginx config test failed; original config restored." >&2
  exit 1
fi

if ! nginx -s reload; then
  cp -a -- "$BACKUP_FILE" "$SITE_FILE"
  nginx -t && nginx -s reload
  echo "Nginx reload failed; original config restored." >&2
  exit 1
fi

echo "Nginx now serves /uploads/ from $UPLOADS_DIR."
