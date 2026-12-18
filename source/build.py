"""يبني واجهة إيبلا شوب من ملفات src إلى ملف HTML واحد.
  python3 source/build.py           -> www/        (نسخة فارغة، هي التي تدخل تطبيق أندرويد)
  python3 source/build.py --demo    -> source/out/demo/ (النسخة التجريبية بالمنتجات والطلبات)
  python3 source/build.py --server  -> www-server/ (نسخة الخادم: كل البيانات على الخادم)
"""
import os, re, sys, shutil
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
DEMO = '--demo' in sys.argv
SRV = '--server' in sys.argv
def rd(p): return open(os.path.join(HERE, 'src', p), encoding='utf8').read()
out = os.path.join(HERE, 'out', 'demo') if DEMO else os.path.join(ROOT, 'www-server') if SRV else os.path.join(ROOT, 'www')
os.makedirs(out, exist_ok=True)
qr = open(os.path.join(HERE, 'vendor', 'qrcode.min.js'), encoding='utf8').read()
h = rd('app2.html')
if SRV: h = h.replace('</head>', '<link rel="manifest" href="/pwa/manifest.webmanifest"><link rel="icon" href="/pwa/icon-192.png"><link rel="apple-touch-icon" href="/pwa/icon-192.png"><meta name="theme-color" media="(prefers-color-scheme: light)" content="#FFFFFF"><meta name="theme-color" media="(prefers-color-scheme: dark)" content="#171412"></head>', 1)
# نسخة الخادم هي المتجر الحقيقي: نص الجولة التجريبية لا يدخل الصفحة (تقرؤه محركات البحث ومعاينات الروابط)
if SRV: h = re.sub(r'<h1>[^<]*</h1>\s*<p class="lead">[^<]*</p>', '', h, count=1)
else: h = re.sub(r'<!--META-->.*?<!--/META-->\n?', '', h, count=1, flags=re.S)
h = h.replace('/*BASECSS*/', rd('base.css')).replace('/*APPCSS*/', rd('app.css') + '\n' + rd('app2.css') + '\n' + rd('final.css') + '\n' + rd('v11.css') + '\n' + rd('fix12.css') + '\n' + rd('look13.css') + '\n' + rd('ship14.css') + '\n' + rd('look15.css') + '\n' + rd('v16.css') + '\n' + rd('jumla.css'))
h = h.replace('/*QRJS*/', '\n/* qrcodejs (MIT) davidshimjs */\n' + qr + '\n')
# البند 140: كود الإدارة والمورد (team) والقاموس الإنجليزي (en) ملفان مستقلان يُحمَّلان عند الحاجة، فتبقى صفحة الزبون أخف
import hashlib
c2 = rd('app2c.js'); cut = c2.index('/*@@MAIN@@')
team = c2[:cut] + '\n' + rd('contract_tpl.js') + '\n' + rd('contract.js') + '\n' + rd('final_adm.js') + '\n' + rd('team_tail.js') + '\n' + rd('jumla_adm.js')
en = '(function(){\n' + rd('i18n_en.js') + '\n' + rd('i18n_en16.js') + '\nwindow.eblaEn(EN_DICT);\n})();\n'
jsdir = os.path.join(out, 'js')
if os.path.isdir(jsdir): shutil.rmtree(jsdir)
os.makedirs(jsdir)
chunk = {}
for k, body in (('team', team), ('en', en)):
    name = 'js/%s.%s.js' % (k, hashlib.sha256(body.encode('utf8')).hexdigest()[:10])
    open(os.path.join(out, name), 'w', encoding='utf8').write(body)
    chunk[k] = name
h = h.replace('/*COMMONJS*/', 'const EMPTY = ' + ('false' if DEMO else 'true') + ';\nconst SERVER = ' + ('true' if SRV else 'false') + ";\nconst CHUNK = {team:'%s', en:'%s'};\n" % (chunk['team'], chunk['en']) + rd('common2_head.js') + '\n' + rd('common2_tail.js'))
h = h.replace('/*APPJS*/', rd('app2a.js') + '\n' + rd('app2b.js') + '\n' + c2[cut:] + '\n' + (rd('app2s.js') + '\n' if SRV else '') + rd('extras.js') + '\n' + rd('ship.js') + '\n' + rd('final.js') + '\n' + rd('v11.js') + '\n' + rd('i18n.js') + '\n' + rd('fix12.js') + '\n' + rd('look13.js') + '\n' + rd('ship14.js') + '\n' + rd('app2d.js') + '\n' + rd('v16.js') + '\n' + rd('jumla.js'))
open(os.path.join(out, 'index.html'), 'w', encoding='utf8').write(h)
for sub in (('img', 'fonts', 'sheikh') if DEMO else ('fonts', 'sheikh', 'pwa') if SRV else ('fonts', 'sheikh')):
    d = os.path.join(out, sub)
    if os.path.isdir(d): shutil.rmtree(d)
    shutil.copytree(os.path.join(HERE, 'assets', sub), d)
if not DEMO and not SRV: shutil.copy(os.path.join(HERE, 'assets', 'offline.html'), os.path.join(out, 'offline.html'))  # صفحة تظهر في تطبيق أندرويد عند انقطاع الاتصال
print(out, len(h) // 1024, 'KB', '+ team', len(team) // 1024, 'KB + en', len(en) // 1024, 'KB')
