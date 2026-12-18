"""إيبلا شوب · فحص الواجهة بمتصفح آلي (البند 86).
يبني النسخة التجريبية، يفتح كل شاشة بقياس موبايل (نهاري وليلي)، ويفشل إذا ظهر:
  خطأ JavaScript، طفح أفقي، نص «undefined» أو «NaN» أمام المستخدم، أو عبارة ممنوعة.
التشغيل:  pip install playwright && playwright install chromium && python3 source/test/ui_check.py
للمتصفح المثبّت مسبقًا:  CHROME=/usr/bin/google-chrome python3 source/test/ui_check.py
"""
import asyncio, functools, http.server, os, subprocess, sys, threading
from playwright.async_api import async_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
DEMO = os.path.join(ROOT, 'source', 'out', 'demo')
ROUTES = ['home', 'cats', 'deals', 'best', 'new', 'all', 'c-pot', 'c-shirt', 'search', 'p-airfryer', 'p-tee', 'cart', 'checkout', 'orders', 'chat', 'returns', 'request',
          'favs', 'account', 'about', 'faq', 'psearch', 'acct-set', 'history', 'supplier', 'supplier-stock', 'statement', 'admin', 'admin-orders', 'admin-delivery',
          'admin-picking', 'admin-products', 'ap-new', 'admin-settings', 'admin-inbox', 'admin-cash', 'admin-reports', 'admin-contracts', 'admin-home']
BANNED = ['افحص قبل', 'قبل أن تدفع', 'عيد ميلاد', 'عيد التحرير', 'الكريسماس']

async def run(port):
    fails = []
    async with async_playwright() as p:
        kw = {'args': ['--no-sandbox']}
        if os.environ.get('CHROME'): kw['executable_path'] = os.environ['CHROME']
        b = await p.chromium.launch(**kw)
        for scheme in ('light', 'dark'):
            c = await b.new_context(viewport={'width': 360, 'height': 780}, locale='ar', color_scheme=scheme, is_mobile=True, has_touch=True)
            pg = await c.new_page()
            errs = []
            pg.on('pageerror', lambda e: errs.append(str(e)))
            # البند 140: كود الإدارة والقاموس الإنجليزي يُحمَّلان عند الحاجة. شاشات الزبون يجب ألا تطلبهما
            chunks, warns = [], []
            pg.on('request', lambda rq: chunks.append(rq.url.split('/js/')[1].split('.')[0]) if '/js/' in rq.url else None)
            pg.on('console', lambda m: warns.append(m.text) if 'chunk on demand' in m.text else None)
            await pg.goto('http://127.0.0.1:%d/index.html#home' % port); await pg.wait_for_timeout(900)
            # سلة فيها قطعة، لتُفحص السلة وإتمام الطلب ممتلئتين
            await pg.evaluate("location.hash='p-kettle'"); await pg.wait_for_timeout(500)
            await pg.evaluate("(()=>{const b=document.querySelector('[data-l13=add]'); if(b) b.click();})()")
            for r in ROUTES:
                errs.clear()
                await pg.evaluate('h=>{location.hash=h}', r); await pg.wait_for_timeout(350)
                info = await pg.evaluate("(()=>{const d=document.documentElement,v=document.querySelector('#view');const t=document.body.innerText;return {over:Math.max(d.scrollWidth,v?v.scrollWidth:0)-d.clientWidth,undef:/(^|[\\s:·(])(undefined|NaN)([\\s·).,]|$)/.test(t),text:t}})()")
                tag = '%s (%s)' % (r, scheme)
                team_route = r.startswith(('admin', 'ap-', 'supplier', 'statement'))
                if team_route and await pg.evaluate("!!document.querySelector('#chLoad')"):
                    await pg.wait_for_timeout(1200)
                    info = await pg.evaluate("(()=>{const d=document.documentElement,v=document.querySelector('#view');const t=document.body.innerText;return {over:Math.max(d.scrollWidth,v?v.scrollWidth:0)-d.clientWidth,undef:/undefined|NaN/.test(t),text:t,load:!!document.querySelector('#chLoad')};})()")
                    if info.get('load'): fails.append(tag + ': كود الإدارة لم يُحمَّل')
                if not team_route and 'team' in chunks: fails.append(tag + ': شاشة زبون طلبت كود الإدارة'); chunks.clear()
                if not team_route and 'en' in chunks: fails.append(tag + ': الواجهة العربية طلبت القاموس الإنجليزي'); chunks.clear()
                if warns: fails.append(tag + ': دالة من كود الإدارة نوديت قبل تحميله: ' + warns[0][:120]); warns.clear()
                if errs: fails.append(tag + ': خطأ JavaScript: ' + errs[0][:160])
                if info['over'] > 2: fails.append(tag + ': طفح أفقي %dpx' % info['over'])
                if info['undef']: fails.append(tag + ': نص undefined أو NaN ظاهر')
                for w in BANNED:
                    if w in info['text']: fails.append(tag + ': عبارة ممنوعة «%s»' % w)
            # الإنجليزية: القاموس يُحمَّل عند اختيارها وتُترجم الواجهة
            await pg.evaluate("location.hash='cart'"); await pg.wait_for_timeout(300)
            await pg.evaluate("setLang('en')"); await pg.wait_for_timeout(1500)
            en = await pg.evaluate("({dir:document.documentElement.dir,t:document.body.innerText})")
            if en['dir'] != 'ltr' or 'My cart' not in en['t']: fails.append('English (%s): الواجهة لم تُترجم بعد تحميل القاموس' % scheme)
            if errs: fails.append('English (%s): خطأ JavaScript: %s' % (scheme, errs[0][:160]))
            await c.close()
        await b.close()
    return fails

def main():
    subprocess.run([sys.executable, os.path.join(ROOT, 'source', 'build.py'), '--demo'], check=True, stdout=subprocess.DEVNULL)
    class Quiet(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a, **k): pass
    handler = functools.partial(Quiet, directory=DEMO)
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), handler)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    fails = asyncio.run(run(srv.server_address[1]))
    srv.shutdown()
    n = len(ROUTES) * 2
    if fails:
        print('\n'.join('FAIL  ' + f for f in fails)); print('\nفشل %d فحصًا من %d شاشة' % (len(fails), n)); sys.exit(1)
    print('نجح فحص الواجهة: %d شاشة (نهاري وليلي) بلا أخطاء' % n)

if __name__ == '__main__': main()
