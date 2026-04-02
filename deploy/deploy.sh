#!/bin/bash
set -e

# ── Config ────────────────────────────────────────────────────────────────────
SERVER="94.131.85.239"
SSH_USER="${1:-root}"          # передай юзера как аргумент: ./deploy.sh ubuntu
REMOTE_DIR="/var/www/orhestra"

echo "▶ Building..."
cd "$(dirname "$0")/.."
npm run build

echo "▶ Uploading dist/ → $SERVER:$REMOTE_DIR"
ssh "$SSH_USER@$SERVER" "mkdir -p $REMOTE_DIR"
scp -r dist/* "$SSH_USER@$SERVER:$REMOTE_DIR/"

echo "▶ Installing nginx config..."
scp deploy/nginx.conf "$SSH_USER@$SERVER:/tmp/orhestra.nginx.conf"
ssh "$SSH_USER@$SERVER" "
  mv /tmp/orhestra.nginx.conf /etc/nginx/sites-available/orhestra
  ln -sf /etc/nginx/sites-available/orhestra /etc/nginx/sites-enabled/orhestra
  rm -f /etc/nginx/sites-enabled/default
  nginx -t && systemctl reload nginx
  echo '✓ nginx reloaded'
"

echo ""
echo "✅ Done! Open: http://swarm-gate.tensor"
