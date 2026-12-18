/* إيبلا شوب جملة · فحوص قواعد الجملة على قاعدة بيانات فارغة
   التشغيل:  DATABASE_URL=postgres://… node test/jumla.js   (أي فشل يوقف النشر) */
'use strict';
const { spawn } = require('child_process'), path = require('path');
const PORT = process.env.JUMLA_PORT || '10098', BASE = 'http://127.0.0.1:' + PORT;
const OWNER = '0930000001', OWNER_PASS = 'Jumla.Owner-2026';
const IMG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
let fails = 0, n = 0;
const ok = (c, label, extra) => { n++; if (c) console.log('  ok  ' + label); else { fails++; console.log('FAIL  ' + label + (extra !== undefined ? '  → ' + JSON.stringify(extra).slice(0, 300) : '')); } };
const mk = (tok, dev) => async (m, p, b) => {
  const h = { 'content-type': 'application/json', 'x-dev': dev }; if (tok) h.authorization = 'Bearer ' + tok;
  const r = await fetch(BASE + p, { method: m, headers: h, body: b ? JSON.stringify(b) : undefined });
  const t = await r.text(); let j = {}; try { j = JSON.parse(t); } catch (e) {}
  return { s: r.status, j, t };
};
const sleep = ms => new Promise(r => setTimeout(r, ms));
const prod = (id, n, p, pe, more) => ({ coll: 'products', id, data: Object.assign({ id, n, cat: 'shirt', p, pe, o: 0, ps: 0, imgs: [IMG], sup: 'M001', sku: 'M001-' + id, pub: 'JM' + id.replace(/\D/g, ''), custom: true, ret: 'wear', d: 'وصف', specs: [], unit: 'سيرية', upc: 6, moq: 3 }, more || {}) });
const P = (r, id) => ((r.j.docs || []).find(d => d.coll === 'products' && d.id === id) || {}).data;

async function main(){
  const anon = mk('', 'jm-anon');
  let r = await anon('POST', '/api/login', { phone: OWNER, pass: OWNER_PASS }); const owner = mk(r.j.token, 'jm-owner');
  r = await owner('POST', '/api/sync', { changes: [{ coll: 'kv', id: 'sups', data: { M001: 'معمل سري' } }, prod('u2001', 'طقم ولادي', 12.5, 15.75), prod('u2002', 'بنطال جينز', 8, 0, { hid: true })] });
  ok(r.s === 200 && !(r.j.docs || []).some(d => d.rejected), 'المالك يضيف منتجات بسعر محلي وسعر تصدير');
  r = await owner('GET', '/api/boot'); ok(P(r, 'u2001') && P(r, 'u2001').p === 12.5 && P(r, 'u2001').pe === 15.75, 'الفريق يرى السعرين', P(r, 'u2001'));

  r = await anon('GET', '/api/boot');
  ok(P(r, 'u2001') && P(r, 'u2001').lock === true && P(r, 'u2001').p === undefined && P(r, 'u2001').pe === undefined && P(r, 'u2001').ps === undefined, 'الزائر: لا سعر أبدًا', P(r, 'u2001'));
  ok(P(r, 'u2002') && P(r, 'u2002').p === undefined && P(r, 'u2002').pe === undefined, 'الزائر: ولا سعر للمنتج المخفي', P(r, 'u2002'));
  ok(!/12\.5|15\.75/.test(r.t), 'لا أثر للسعرين في رد الزائر');
  ok(P(r, 'u2001').moq === 3 && P(r, 'u2001').unit === 'سيرية', 'وحدة البيع وأقل كمية تظهر للجميع');
  r = await anon('GET', '/p/JM2001'); const metas = (r.t.match(/<meta [^>]*>|<title>[^<]*<\/title>/g) || []).join(' ');
  ok(r.s === 200 && /طقم ولادي/.test(metas) && !/12\.5|15\.75|\$/.test(metas), 'معاينة رابط المنتج بلا سعر', metas.slice(0, 300));

  r = await anon('POST', '/api/cust/register', { phone: '0944111222', name: 'تاجر محلي', pass: 'abcdef', city: 'حلب' }); ok(r.s >= 400, 'التسجيل بلا اسم المحل يُرفض', r.s);
  r = await anon('POST', '/api/cust/register', { phone: '0944111222', name: 'تاجر محلي', pass: 'abcdef', shop: 'ألبسة النور', act: 'ألبسة ولادية', city: 'حلب' });
  ok(r.s === 200 && r.j.me && r.j.me.tr && r.j.me.tr.st === 'pending' && r.j.me.tr.kind === 'local', 'التاجر الجديد: قيد المراجعة، محلي', r.j.me);
  const loc = mk(r.j.token, 'jm-local');
  r = await loc('GET', '/api/boot'); ok(P(r, 'u2001').p === undefined && P(r, 'u2001').lock, 'التاجر قيد المراجعة لا يرى الأسعار', P(r, 'u2001'));
  const t0 = r.j.now;
  r = await loc('POST', '/api/orders', { name: 'تاجر محلي', phone: '0944111222', area: 'aleppo', addr: 'حلب، سوق التلل، محل 5', items: [{ id: 'u2001', q: 3 }] });
  ok(r.s === 403, 'التاجر قيد المراجعة لا يطلب', r.s);
  r = await loc('POST', '/api/custs/tr', { phone: '0944111222', st: 'ok' }); ok(r.s === 403, 'التاجر لا يوافق على نفسه', r.s);

  r = await owner('GET', '/api/custs'); const c = (r.j.custs || []).find(x => x.phone === '0944111222');
  ok(c && c.shop === 'ألبسة النور' && c.city === 'حلب' && c.tr.st === 'pending', 'الإدارة ترى التاجر وبياناته', c);
  await sleep(5);
  r = await owner('POST', '/api/custs/tr', { phone: '0944111222', st: 'ok', kind: 'local' }); ok(r.s === 200 && r.j.tr.st === 'ok', 'الإدارة توافق على التاجر', r.j);
  r = await loc('GET', '/api/pull?since=' + t0);
  ok(P(r, 'u2001') && P(r, 'u2001').p === 12.5 && P(r, 'u2001').pe === undefined && !P(r, 'u2001').lock && r.j.me.tr.st === 'ok', 'بعد الموافقة يصله سعره المحلي فقط مع أول سحب', P(r, 'u2001'));
  r = await loc('POST', '/api/orders', { name: 'تاجر محلي', phone: '0944111222', area: 'aleppo', addr: 'حلب، سوق التلل، محل 5', items: [{ id: 'u2001', q: 2 }] });
  ok(r.s === 400 && /أقل كمية/.test(r.j.error || ''), 'أقل من أقل كمية يُرفض', r.j);
  r = await loc('POST', '/api/orders', { name: 'تاجر محلي', phone: '0944111222', area: 'aleppo', addr: 'حلب، سوق التلل، محل 5', items: [{ id: 'u2001', q: 40 }], pay: 'sham' });
  const o = r.j.order || {};
  ok(r.s === 200 && /^JM-/.test(o.no || '') && o.items[0].ps === 1250 && o.sub === 50000 && o.pay === 'cod' && o.kind === 'local' && o.status === 'dep' && o.conf, 'طلب محلي: بالسعر المحلي، دفع عند الاستلام فقط، ينتظر التأكيد، وكمية فوق 20', o);

  r = await anon('POST', '/api/cust/register', { phone: '+964 770 123 4567', name: 'تاجر عراقي', pass: 'abcdef', shop: 'أسواق بغداد', city: 'بغداد', country: 'العراق', area: 'abroad' });
  ok(r.s === 200 && r.j.me.tr.kind === 'export', 'تاجر من خارج سوريا: تصدير مبدئيًا', r.j.me);
  const ex = mk(r.j.token, 'jm-export'), exPhone = r.j.me.phone;
  await owner('POST', '/api/custs/tr', { phone: exPhone, st: 'ok', kind: 'export' });
  r = await ex('GET', '/api/boot'); ok(P(r, 'u2001').p === 15.75 && P(r, 'u2001').pe === undefined && !/12\.5/.test(r.t), 'تاجر التصدير يرى سعر التصدير فقط', P(r, 'u2001'));
  r = await ex('POST', '/api/orders', { name: 'تاجر عراقي', phone: '+964 770 123 4567', area: 'abroad', country: 'العراق', addr: 'بغداد، الشورجة، محل 12', items: [{ id: 'u2001', q: 3 }] });
  ok(r.s === 200 && r.j.order.items[0].ps === 1580 && r.j.order.kind === 'export' && r.j.order.pay === 'cod' && r.j.order.status === 'dep', 'طلب تصدير بسعر التصدير، وينتظر الاتفاق والتأكيد', r.j.order);

  await owner('POST', '/api/custs/tr', { phone: '0944111222', st: 'stop' });
  r = await loc('GET', '/api/boot'); ok(P(r, 'u2001').p === undefined, 'التاجر الموقوف لا يرى الأسعار', P(r, 'u2001'));
  r = await loc('POST', '/api/orders', { name: 'تاجر محلي', phone: '0944111222', area: 'aleppo', addr: 'حلب، سوق التلل، محل 5', items: [{ id: 'u2001', q: 3 }] }); ok(r.s === 403, 'ولا يطلب', r.s);
  r = await anon('GET', '/api/boot'); ok(!/معمل سري|M001/.test(r.t), 'اسم المعمل ورمزه لا يصلان لأحد');
}

(async () => {
  const child = spawn(process.execPath, [path.join(__dirname, '..', 'index.js')], { env: Object.assign({}, process.env, { PORT, NODE_ENV: 'production', OWNER_PHONE: OWNER, OWNER_PASSWORD: OWNER_PASS }), stdio: ['ignore', 'inherit', 'inherit'] });
  let up = false;
  for (let i = 0; i < 60 && !up; i++){ await sleep(500); try { up = (await fetch(BASE + '/healthz')).ok; } catch (e) {} }
  if (!up){ console.log('FAIL  الخادم لم يبدأ'); child.kill(); process.exit(1); }
  try { await main(); } catch (e) { fails++; console.log('FAIL  خطأ غير متوقع: ' + (e.stack || e)); }
  child.kill();
  console.log(fails ? '\nفشل ' + fails + ' من ' + n : '\nنجحت كل فحوص الجملة: ' + n);
  process.exit(fails ? 1 : 0);
})();
