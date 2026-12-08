#!/usr/bin/env bash
# إزالة برنامج الجملة بالكامل من الخادم دون المساس بمتجر التجزئة.
# الاستخدام: bash uninstall.sh jumla.eblashop.com [--keep-data]
# مع --keep-data تبقى قاعدة البيانات ونسخها الاحتياطية (يمكن إرجاع البرنامج لاحقًا).
set -euo pipefail
DOMAIN="${1:?اكتب النطاق الفرعي}"; KEEP="${2:-}"
systemctl disable --now eblashop-jumla 2>/dev/null || true
rm -f /etc/systemd/system/eblashop-jumla.service; systemctl daemon-reload
rm -f /etc/nginx/sites-enabled/eblashop-jumla /etc/nginx/sites-available/eblashop-jumla /etc/nginx/conf.d/eblashop-jumla-limits.conf
nginx -t && systemctl reload nginx
certbot delete --cert-name "$DOMAIN" --non-interactive 2>/dev/null || true
rm -f /etc/cron.daily/eblashop-jumla-backup
rm -rf /opt/eblashop-jumla
if [ "$KEEP" != "--keep-data" ]; then
  sudo -u postgres dropdb --if-exists eblashop_jumla
  sudo -u postgres psql -c "drop role if exists jumla"
  rm -rf /var/backups/eblashop-jumla
  rm -f /etc/eblashop-jumla.env
fi
userdel jumla 2>/dev/null || true
echo "wholesale removed; retail untouched"
