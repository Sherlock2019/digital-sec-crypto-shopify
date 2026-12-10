# Runs ON the EC2 (sent by deploy/ec2-deploy.sh). Blue/green: two systemd slots on loopback ports,
# nginx points at the live one; a new slot must pass the health check before the switch; the old slot keeps running.
set -euo pipefail
MODE=${MODE:-deploy}
PUB=aitrade.100-31-100-157.sslip.io
BASE=$HOME/aitrade
UP=/etc/nginx/conf.d/aitrade-upstream.conf
SITE=/etc/nginx/sites-available/aitrade
ACME=/var/www/aitrade-acme
UNIT=/etc/systemd/system/aitrade@.service

live_port() { sudo grep -oE '127\.0\.0\.1:[0-9]+' "$UP" 2>/dev/null | cut -d: -f2 || true; }
other() { if [ "$1" = 3520 ]; then echo 3522; else echo 3520; fi; }
healthy() {
  curl -fsS -m 3 "http://127.0.0.1:$1/healthz" | grep -q investment-studio || return 1
  [ "$(curl -s -o /dev/null -m 3 -w '%{http_code}' "http://127.0.0.1:$1/studio")" = 200 ] || return 1
  curl -s -o /dev/null -m 3 -w '%{redirect_url}' "http://127.0.0.1:$1/" | grep -q 'studio#marketplace'
}
switch_to() {
  [ -f "$UP" ] && sudo cp "$UP" /tmp/aitrade-upstream.bak
  echo "upstream aitrade_live { server 127.0.0.1:$1; keepalive 8; }" | sudo tee "$UP" >/dev/null
  if sudo nginx -t 2>/dev/null; then sudo systemctl reload nginx; echo "nginx -> 127.0.0.1:$1"
  else echo "nginx -t failed, restoring"; [ -f /tmp/aitrade-upstream.bak ] && sudo cp /tmp/aitrade-upstream.bak "$UP"; sudo nginx -t; exit 1; fi
}

if [ "$MODE" = rollback ]; then
  LIVE=$(live_port); PREV=$(other "$LIVE")
  healthy "$PREV" || { echo "previous slot $PREV is not healthy: no rollback"; exit 1; }
  switch_to "$PREV"; echo "ROLLED BACK to slot $PREV ($(readlink "$BASE/slot-$PREV"))"; exit 0
fi
if [ "$MODE" = status ]; then
  LIVE=$(live_port); echo "live slot: $LIVE -> $(readlink "$BASE/slot-$LIVE" 2>/dev/null)"
  for p in 3520 3522; do printf 'slot %s: %s %s\n' "$p" "$(systemctl is-active aitrade@$p)" "$(readlink "$BASE/slot-$p" 2>/dev/null)"; done; exit 0
fi

# 1. code: bundle -> bare repo -> releases/<stamp>
mkdir -p "$BASE/releases"
[ -d "$BASE/repo.git" ] || git init -q --bare "$BASE/repo.git"
git -C "$BASE/repo.git" fetch -q /tmp/aitrade.bundle +main:refs/heads/main
REV=$(git -C "$BASE/repo.git" rev-parse --short main)
REL="$BASE/releases/$(date +%Y%m%d-%H%M%S)-$REV"
mkdir -p "$REL"; git -C "$BASE/repo.git" archive main | tar -x -C "$REL"
echo "release $REL"

# 2. new slot = the one that is not live
LIVE=$(live_port); NEW=$(other "${LIVE:-3522}")
ln -sfn "$REL" "$BASE/slot-$NEW"
if [ ! -f "$UNIT" ]; then
  sudo tee "$UNIT" >/dev/null <<UNITEOF
[Unit]
Description=AITRADE investment studio (slot %i)
After=network.target
[Service]
User=$(whoami)
WorkingDirectory=$BASE/slot-%i/securities
Environment=PORT=%i HOST=127.0.0.1 ALIAS_PORT=%i NODE_ENV=production
ExecStart=$(command -v node) server.js
Restart=on-failure
Nice=10
MemoryMax=300M
[Install]
WantedBy=multi-user.target
UNITEOF
  sudo systemctl daemon-reload
fi
sudo systemctl enable -q "aitrade@$NEW"; sudo systemctl restart "aitrade@$NEW"
ok=0; for i in $(seq 1 20); do if healthy "$NEW"; then ok=1; break; fi; sleep 1; done
if [ $ok != 1 ]; then echo "slot $NEW FAILED health check - live site unchanged"; sudo journalctl -u "aitrade@$NEW" -n 20 --no-pager; exit 1; fi
echo "slot $NEW healthy"

# 3. nginx site + HTTPS (first deploy only)
if [ ! -f "$SITE" ]; then
  switch_to "$NEW"
  sudo mkdir -p "$ACME"
  sudo tee "$SITE" >/dev/null <<NGX
server {
  listen 80; listen [::]:80;
  server_name $PUB;
  location /.well-known/acme-challenge/ { root $ACME; }
  location / { proxy_pass http://aitrade_live; proxy_http_version 1.1; proxy_set_header Connection ""; proxy_set_header Host \$host; proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for; proxy_set_header X-Forwarded-Proto \$scheme; }
}
NGX
  sudo ln -sfn "$SITE" /etc/nginx/sites-enabled/aitrade
  sudo nginx -t && sudo systemctl reload nginx
  if sudo certbot certonly --webroot -w "$ACME" -d "$PUB" --non-interactive --agree-tos --keep-until-expiring --deploy-hook "systemctl reload nginx" >/tmp/aitrade-certbot.log 2>&1 \
     || sudo certbot certonly --webroot -w "$ACME" -d "$PUB" --non-interactive --agree-tos --register-unsafely-without-email --keep-until-expiring --deploy-hook "systemctl reload nginx" >>/tmp/aitrade-certbot.log 2>&1; then
    sudo cp "$SITE" /tmp/aitrade-site.http
    sudo tee "$SITE" >/dev/null <<NGX
server {
  listen 80; listen [::]:80;
  server_name $PUB;
  location /.well-known/acme-challenge/ { root $ACME; }
  location / { return 301 https://\$host\$request_uri; }
}
server {
  listen 443 ssl; listen [::]:443 ssl;
  server_name $PUB;
  ssl_certificate /etc/letsencrypt/live/$PUB/fullchain.pem;
  ssl_certificate_key /etc/letsencrypt/live/$PUB/privkey.pem;
  location / { proxy_pass http://aitrade_live; proxy_http_version 1.1; proxy_set_header Connection ""; proxy_set_header Host \$host; proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for; proxy_set_header X-Forwarded-Proto \$scheme; }
}
NGX
    if sudo nginx -t 2>/dev/null; then sudo systemctl reload nginx; echo "HTTPS on"; else sudo cp /tmp/aitrade-site.http "$SITE"; sudo systemctl reload nginx; echo "443 block failed: kept HTTP"; fi
  else echo "certbot failed (see /tmp/aitrade-certbot.log): serving HTTP only"; tail -5 /tmp/aitrade-certbot.log; fi
else
  switch_to "$NEW"
fi

# 4. keep the previous slot running for rollback; keep the last 5 releases
ls -1dt "$BASE"/releases/* | tail -n +6 | while read -r d; do
  [ "$(readlink "$BASE/slot-3520")" = "$d" ] || [ "$(readlink "$BASE/slot-3522")" = "$d" ] || rm -rf "$d"; done
echo "LIVE slot $NEW ($REV). Rollback: bash deploy/ec2-deploy.sh rollback"
