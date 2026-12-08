#!/usr/bin/env bash
# إيبلا شوب جملة · تجهيز البرنامج على نفس خادم إيبلا شوب (Ubuntu، كمستخدم root، آمن للتكرار)
# الاستخدام: bash setup.sh SUBDOMAIN EMAIL ADMIN_PHONE ADMIN_PASSWORD
#
# قاعدة صارمة: هذا الملف لا يلمس أي شيء يخص متجر التجزئة.
#   - مجلده الخاص: /opt/eblashop-jumla        (التجزئة: /opt/eblashop)
#   - مستخدم نظام خاص: jumla                    (التجزئة: ebla)
#   - قاعدة بيانات خاصة: eblashop_jumla / jumla  (التجزئة: eblashop / ebla)
#   - منفذ خاص: 10100                           (التجزئة: 10000)
#   - خدمة خاصة: eblashop-jumla.service
#   - ملف nginx خاص للنطاق الفرعي فقط، بلا default_server، ولا يحذف ولا يعدّل ملفات غيره
#   - شهادة HTTPS خاصة للنطاق الفرعي فقط
#   - لا يغيّر الجدار الناري ولا إعدادات SSH ولا يثبّت أو يحدّث Node إن كان موجودًا
set -euo pipefail
DOMAIN="${1:?اكتب النطاق الفرعي، مثل jumla.eblashop.com}"; EMAIL="${2:-}"; ADMIN_PHONE="${3:-}"; ADMIN_PASSWORD="${4:-}"
APP=/opt/eblashop-jumla; ENVF=/etc/eblashop-jumla.env; PORT=10100
export DEBIAN_FRONTEND=noninteractive

# نفس الأدوات التي يستخدمها متجر التجزئة؛ لا نثبّت إلا الناقص منها
command -v node >/dev/null || { echo "Node غير موجود على الخادم. هذا البرنامج يتوقع خادم إيبلا شوب الجاهز"; exit 1; }
for p in nginx postgresql certbot rsync openssl; do dpkg -s "$p" >/dev/null 2>&1 || NEED="${NEED:-} $p"; done
if [ -n "${NEED:-}" ]; then apt-get update -y; apt-get install -y $NEED; fi

id jumla >/dev/null 2>&1 || useradd --system --home "$APP" --shell /usr/sbin/nologin jumla
mkdir -p "$APP" /var/backups/eblashop-jumla

if [ ! -f "$ENVF" ]; then
  DBPASS=$(openssl rand -hex 18)
  sudo -u postgres psql -v ON_ERROR_STOP=1 -c "create role jumla login password '$DBPASS'" || sudo -u postgres psql -c "alter role jumla password '$DBPASS'"
  sudo -u postgres psql -lqt | cut -d'|' -f1 | grep -qw eblashop_jumla || sudo -u postgres createdb -O jumla eblashop_jumla
  umask 077
  cat > "$ENVF" <<ENV
NODE_ENV=production
PORT=$PORT
DATABASE_URL=postgres://jumla:$DBPASS@127.0.0.1:5432/eblashop_jumla
ADMIN_PHONE=$ADMIN_PHONE
ADMIN_PASSWORD=$ADMIN_PASSWORD
ENV
fi
if [ -n "$ADMIN_PASSWORD" ]; then
  sed -i "s|^ADMIN_PHONE=.*|ADMIN_PHONE=$ADMIN_PHONE|; s|^ADMIN_PASSWORD=.*|ADMIN_PASSWORD=$ADMIN_PASSWORD|" "$ENVF"
fi
chmod 600 "$ENVF"

cat > /etc/systemd/system/eblashop-jumla.service <<UNIT
[Unit]
Description=Ebla Shop Wholesale (jumla)
After=network.target postgresql.service
[Service]
User=jumla
WorkingDirectory=$APP/server
EnvironmentFile=$ENVF
ExecStart=/usr/bin/env node index.js
Restart=always
RestartSec=3
NoNewPrivileges=true
ProtectSystem=full
ProtectHome=true
PrivateTmp=true
MemoryMax=400M
[Install]
WantedBy=multi-user.target
UNIT
systemctl daemon-reload; systemctl enable eblashop-jumla

# ---------- nginx: ملف واحد خاص بالنطاق الفرعي ----------
LE=/etc/letsencrypt/live/$DOMAIN
mkdir -p /var/www/html
cat > /etc/nginx/conf.d/eblashop-jumla-limits.conf <<'NGX'
map $request_method $jumla_post { default ""; POST $binary_remote_addr; PUT $binary_remote_addr; PATCH $binary_remote_addr; }
limit_req_zone $jumla_post zone=jumla_post:10m rate=5r/s;
NGX
PROXY="client_max_body_size 8m;
  location /.well-known/acme-challenge/ { root /var/www/html; }
  location / {
    limit_req zone=jumla_post burst=30 nodelay;
    limit_req_status 429;
    proxy_pass http://127.0.0.1:$PORT;
    proxy_set_header Host \$host;
    proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto \$scheme;
    proxy_read_timeout 60s;
  }"
if [ -f /proc/net/if_inet6 ]; then L80='listen 80; listen [::]:80;'; L443='listen 443 ssl http2; listen [::]:443 ssl http2;'; else L80='listen 80;'; L443='listen 443 ssl http2;'; fi
write_nginx(){
  if [ -f "$LE/fullchain.pem" ]; then
    cat > /etc/nginx/sites-available/eblashop-jumla <<NGX
server { $L80 server_name $DOMAIN; location /.well-known/acme-challenge/ { root /var/www/html; } location / { return 301 https://$DOMAIN\$request_uri; } }
server { $L443 server_name $DOMAIN;
  ssl_certificate $LE/fullchain.pem; ssl_certificate_key $LE/privkey.pem; ssl_protocols TLSv1.2 TLSv1.3;
  gzip on; gzip_types text/css application/javascript application/json image/svg+xml;
  $PROXY
}
NGX
  else
    cat > /etc/nginx/sites-available/eblashop-jumla <<NGX
server { $L80 server_name $DOMAIN;
  $PROXY
}
NGX
  fi
  ln -sf /etc/nginx/sites-available/eblashop-jumla /etc/nginx/sites-enabled/eblashop-jumla
  # إن فشل الفحص نحذف ملفنا فقط ونترك nginx كما كان، فلا يتأثر متجر التجزئة
  if nginx -t 2>/dev/null; then systemctl reload nginx; else
    echo "nginx رفض الإعداد الجديد، أزلته وتركت الخادم كما كان"; nginx -t || true
    rm -f /etc/nginx/sites-enabled/eblashop-jumla /etc/nginx/conf.d/eblashop-jumla-limits.conf; systemctl reload nginx; exit 1
  fi
}
write_nginx

# ---------- HTTPS للنطاق الفرعي فقط، حين يشير إلى هذا الخادم ----------
MYIP=$(curl -fsS https://api.ipify.org || true)
DNSIP=$(getent ahostsv4 "$DOMAIN" | awk '{print $1; exit}' || true)
if [ -n "$MYIP" ] && [ "$MYIP" = "$DNSIP" ]; then
  if [ -n "$EMAIL" ]; then MAIL=(-m "$EMAIL"); else MAIL=(--register-unsafely-without-email); fi
  if [ ! -f "$LE/fullchain.pem" ]; then
    certbot certonly --webroot -w /var/www/html -d "$DOMAIN" --cert-name "$DOMAIN" --non-interactive --agree-tos "${MAIL[@]}" --deploy-hook "systemctl reload nginx" \
      && write_nginx || echo "certbot فشل، سيعاد المحاولة في النشر التالي"
  fi
else
  echo "النطاق $DOMAIN يشير إلى '$DNSIP' والخادم '$MYIP': HTTPS مؤجل حتى يُضاف سجل DNS"
fi

# نسخة احتياطية يومية لقاعدة الجملة فقط، 14 يومًا
cat > /etc/cron.daily/eblashop-jumla-backup <<'CRON'
#!/bin/sh
sudo -u postgres pg_dump eblashop_jumla | gzip > /var/backups/eblashop-jumla/db-$(date +%F).sql.gz
find /var/backups/eblashop-jumla -name 'db-*.sql.gz' -mtime +14 -delete
CRON
chmod +x /etc/cron.daily/eblashop-jumla-backup
echo "jumla setup done"
