#!/usr/bin/env bash
# إيبلا شوب جملة · تجهيز البرنامج على نفس خادم إيبلا شوب (Ubuntu، كمستخدم root، آمن للتكرار)
# الاستخدام: bash setup.sh SUBDOMAIN EMAIL OWNER_PHONE
# الأسرار تُقرأ من الملف المؤقت /root/.jumla-deploy.env الذي يكتبه النشر ثم يُحذف.
#
# قاعدة صارمة: هذا الملف لا يلمس أي شيء يخص متجر التجزئة.
#   - مجلده الخاص: /opt/eblashop-jumla        (التجزئة: /opt/eblashop)
#   - مستخدم نظام خاص: jumla                    (التجزئة: ebla)
#   - قاعدة بيانات خاصة: eblashop_jumla / jumla  (التجزئة: eblashop / ebla)
#   - منفذ خاص: 10100                           (التجزئة: 10000)
#   - خدمة خاصة: eblashop-jumla.service         (التجزئة: eblashop.service)
#   - ملف nginx خاص للنطاق الفرعي فقط، بلا default_server، ولا يحذف ولا يعدّل ملفات غيره
#   - شهادة HTTPS خاصة للنطاق الفرعي فقط
#   - لا يغيّر الجدار الناري ولا إعدادات SSH ولا يثبّت أو يحدّث Node
set -euo pipefail
DOMAIN="${1:?اكتب النطاق الفرعي، مثل jumla.eblashop.com}"; EMAIL="${2:-}"; OWNER_PHONE="${3:-}"; OWNER_PASSWORD=""
APP=/opt/eblashop-jumla; ENVF=/etc/eblashop-jumla.env; BK=/var/backups/eblashop-jumla; PORT=10100
SECF=/root/.jumla-deploy.env
if [ -f "$SECF" ]; then
  _op=$(sed -n 's/^OWNER_PASSWORD=//p' "$SECF" | head -1); _ak=$(sed -n 's/^AI_KEY=//p' "$SECF" | head -1)
  if [ -n "$_op" ]; then OWNER_PASSWORD="$_op"; fi
  if [ -n "$_ak" ]; then AI_KEY="$_ak"; fi
  grep -E '^(SHIP_API_TRACK_URL|SHIP_API_KEY|SHIP_API_AUTH|SHIP_API_STATUS|AI_CHAT_URL|AI_CHAT_KEY|AI_CHAT_MODEL)=.+' "$SECF" > /root/.jumla-opt.env 2>/dev/null || true
  rm -f "$SECF"; unset _op _ak
fi
export DEBIAN_FRONTEND=noninteractive

# نفس الأدوات التي يستخدمها متجر التجزئة؛ لا نثبّت إلا الناقص منها
command -v node >/dev/null || { echo "Node غير موجود على الخادم. هذا البرنامج يتوقع خادم إيبلا شوب الجاهز"; exit 1; }
for p in nginx postgresql certbot rsync openssl; do dpkg -s "$p" >/dev/null 2>&1 || NEED="${NEED:-} $p"; done
if [ -n "${NEED:-}" ]; then apt-get update -y; apt-get install -y $NEED; fi

id jumla >/dev/null 2>&1 || useradd --system --home "$APP" --shell /usr/sbin/nologin jumla
mkdir -p "$APP/downloads" "$APP/models" "$BK"

if [ ! -f "$ENVF" ]; then
  DBPASS=$(openssl rand -hex 18)
  sudo -u postgres psql -v ON_ERROR_STOP=1 -c "create role jumla login password '$DBPASS'" || sudo -u postgres psql -c "alter role jumla password '$DBPASS'"
  sudo -u postgres psql -lqt | cut -d'|' -f1 | grep -qw eblashop_jumla || sudo -u postgres createdb -O jumla eblashop_jumla
  umask 077
  cat > "$ENVF" <<ENV
NODE_ENV=production
PORT=$PORT
SITE_URL=https://$DOMAIN
DATABASE_URL=postgres://jumla:$DBPASS@127.0.0.1:5432/eblashop_jumla
OWNER_PHONE=$OWNER_PHONE
OWNER_PASSWORD=$OWNER_PASSWORD
ENV
fi
if [ -n "$OWNER_PASSWORD" ] && ! grep -q "^OWNER_PASSWORD=.\+" "$ENVF"; then sed -i "s|^OWNER_PASSWORD=.*|OWNER_PASSWORD=$OWNER_PASSWORD|" "$ENVF"; fi
if [ -n "${AI_KEY:-}" ]; then
  if grep -q "^ANTHROPIC_API_KEY=" "$ENVF"; then sed -i "s|^ANTHROPIC_API_KEY=.*|ANTHROPIC_API_KEY=$AI_KEY|" "$ENVF"; else echo "ANTHROPIC_API_KEY=$AI_KEY" >> "$ENVF"; fi
fi
if [ -s /root/.jumla-opt.env ]; then
  while IFS= read -r line; do
    k="${line%%=*}"
    grep -v "^$k=" "$ENVF" > "$ENVF.tmp" || true
    printf '%s\n' "$line" >> "$ENVF.tmp"; mv "$ENVF.tmp" "$ENVF"
  done < /root/.jumla-opt.env
fi
rm -f /root/.jumla-opt.env
chmod 600 "$ENVF"

# نموذج قص الخلفية: نأخذ نسخة التجزئة إن وُجدت (قراءة فقط)، وإلا ننزّله
MODEL=$APP/models/silueta.onnx; MODEL_SHA=75da6c8d2f8096ec743d071951be73b4a8bc7b3e51d9a6625d63644f90ffeedb
if ! echo "$MODEL_SHA  $MODEL" | sha256sum -c --status 2>/dev/null; then
  if echo "$MODEL_SHA  /opt/eblashop/models/silueta.onnx" | sha256sum -c --status 2>/dev/null; then cp /opt/eblashop/models/silueta.onnx "$MODEL"
  elif curl -fsSL --retry 3 --max-time 300 -o "$MODEL.part" https://github.com/danielgatis/rembg/releases/download/v0.0.0/silueta.onnx && echo "$MODEL_SHA  $MODEL.part" | sha256sum -c --status; then mv "$MODEL.part" "$MODEL"
  else rm -f "$MODEL.part"; echo "WARNING: cutout model missing; on-device cutout is used"; fi
fi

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
MemoryMax=600M
[Install]
WantedBy=multi-user.target
UNIT
systemctl daemon-reload; systemctl enable eblashop-jumla

# ---------- nginx: ملف واحد خاص بالنطاق الفرعي ----------
LE=/etc/letsencrypt/live/$DOMAIN
mkdir -p /var/www/html
cat > /etc/nginx/conf.d/eblashop-jumla-limits.conf <<'NGX'
map $request_method $jumla_post { default ""; POST $binary_remote_addr; }
limit_req_zone $jumla_post zone=jumla_post:10m rate=5r/s;
limit_req_zone $binary_remote_addr zone=jumla_all:10m rate=40r/s;
NGX
PROXY="client_max_body_size 16m;
  gzip on; gzip_comp_level 5; gzip_min_length 1024;
  gzip_types text/css application/javascript application/json image/svg+xml application/manifest+json;
  location /.well-known/acme-challenge/ { root /var/www/html; }
  location / {
    limit_req zone=jumla_post burst=40 nodelay;
    limit_req zone=jumla_all burst=300 nodelay;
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
  # إن فشل الفحص نحذف ملفاتنا فقط ونترك nginx كما كان، فلا يتأثر متجر التجزئة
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
