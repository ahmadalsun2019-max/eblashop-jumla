#!/usr/bin/env bash
# يبني النسخة التجريبية (بدون خادم) في المجلد المعطى، افتراضيًا dist-demo/
# الاستعمال: bash demo/build.sh [المجلد]
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
OUT="${1:-$ROOT/dist-demo}"
mkdir -p "$OUT"
cp -r "$ROOT/public/." "$OUT/"
cp "$ROOT/demo/demo.js" "$ROOT/demo/demo.css" "$OUT/"
cp "$ROOT/demo/img/"*.webp "$OUT/img/"
# مسارات نسبية حتى تعمل من أي مكان (رابط تجريبي أو داخل تطبيق أندرويد)
sed -i -e 's#"/img/#"img/#g; s#"/fonts/#"fonts/#g; s#"/style.css#"style.css#g; s#"/i18n.js#"i18n.js#g; s#"/app.js#"app.js#g; s#"/manifest.json#"manifest.json#g' "$OUT/index.html"
sed -i -e 's#<script src="app.js#<script src="demo.js"></script>\n<script src="app.js#' -e 's#</head>#<link rel="stylesheet" href="demo.css">\n</head>#' "$OUT/index.html"
sed -i -e 's#url(/fonts/#url(fonts/#g; s#url(/img/#url(img/#g' "$OUT/style.css"
sed -i -e "s#\"/img/#\"img/#g; s#'/img/#'img/#g" "$OUT/app.js" "$OUT/manifest.json"
sed -i -e 's#<title>إيبلا شوب جملة</title>#<title>إيبلا شوب جملة · نسخة تجريبية</title>#' "$OUT/index.html"
sed -i -e 's#</title>#</title>\n<meta name="claude:search" content="نسخة تجريبية من متجر جملة للألبسة السورية: كتالوج منتجات بصور، أسعار تظهر للتاجر المعتمد فقط، سلة وطلبات بتأكيد مرتين، ولوحة إدارة. فيها شريط لتبديل العرض بين زائر وتاجر وإدارة. Demo wholesale clothing store app.">#' "$OUT/index.html"
echo "built $OUT"
