#!/bin/bash
# One-time installation, from a directory containing this script and sync.sh.
set -euo pipefail
cd "$(dirname "$0")"
trap 'echo "Setup stopped at line $LINENO. Check the error above."' ERR
sudo -v
for path in /etc/nginx/sites-{available,enabled}/portfolio /usr/local/bin/portfolio-sync /etc/systemd/system/portfolio-sync.{timer,service} /var/www/portfolio; do
  if sudo test -e "$path"; then echo "Already exists: $path"; exit 1; fi
done
sudo useradd --system --no-create-home --home-dir /var/www/portfolio --shell /usr/sbin/nologin portfolio-web
sudo install -d -o portfolio-web -g portfolio-web -m 755 /var/www/portfolio
sudo install -m 755 sync.sh /usr/local/bin/portfolio-sync
sudo tee /etc/systemd/system/portfolio-sync.service >/dev/null <<'SERVICE'
[Unit]
Description=Fetch the published static portfolio
After=network-online.target

[Service]
Type=oneshot
User=portfolio-web
ExecStart=/usr/local/bin/portfolio-sync
PrivateTmp=yes
ProtectHome=yes
ProtectSystem=strict
ReadWritePaths=/var/www/portfolio
NoNewPrivileges=yes
TimeoutStartSec=90
SERVICE
sudo tee /etc/systemd/system/portfolio-sync.timer >/dev/null <<'TIMER'
[Unit]
Description=Refresh portfolio from GitHub

[Timer]
OnBootSec=1min
OnUnitInactiveSec=2min
AccuracySec=10s

[Install]
WantedBy=timers.target
TIMER
sudo systemctl daemon-reload
sudo systemctl start portfolio-sync.service
test -s /var/www/portfolio/current/index.html
sudo tee /etc/nginx/sites-available/portfolio >/dev/null <<'NGINX'
server {
    listen 80;
    listen [::]:80;
    server_name tejashreedumasia.me www.tejashreedumasia.me;
    root /var/www/portfolio/current;
    index index.html;
    add_header X-Content-Type-Options nosniff;
    location / { try_files $uri $uri/ =404; }
    location ~ /\. { deny all; }
}
NGINX
sudo ln -s /etc/nginx/sites-available/portfolio /etc/nginx/sites-enabled/portfolio
if sudo nginx -t; then
  sudo systemctl reload nginx
else
  sudo unlink /etc/nginx/sites-enabled/portfolio
  exit 1
fi
sudo systemctl enable --now portfolio-sync.timer
echo "Portfolio is live."
