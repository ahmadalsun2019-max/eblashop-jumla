#!/usr/bin/env bash
# يُشغَّل على الخادم بعد نسخ الملفات: يثبّت الحزم ويعيد تشغيل خدمة الجملة فقط ويتأكد أنها تعمل
set -euo pipefail
cd /opt/eblashop-jumla/server
npm install --omit=dev --no-audit --no-fund
chown -R jumla:jumla /opt/eblashop-jumla
systemctl restart eblashop-jumla
for i in $(seq 1 20); do curl -fsS http://127.0.0.1:10100/healthz >/dev/null && { echo "eblashop-jumla is up"; exit 0; }; sleep 1; done
journalctl -u eblashop-jumla -n 60 --no-pager; exit 1
