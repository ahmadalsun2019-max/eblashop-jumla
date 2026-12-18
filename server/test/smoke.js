/* إيبلا شوب · اختبار سريع قبل النشر
   يشغّل الخادم على قاعدة بيانات فارغة ويتحقق من أهم المسارات وقواعد الأمان.
   التشغيل:  DATABASE_URL=postgres://… node test/smoke.js
   أي فشل يوقف النشر (رمز الخروج 1). */
'use strict';
const { spawn } = require('child_process'), path = require('path');
const PORT = process.env.SMOKE_PORT || '10099', BASE = 'http://127.0.0.1:' + PORT;
const OWNER = '0930000001', OWNER_PASS = 'Smoke.Owner-2026';
const IMG = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAA0JCgsKCA0LCgsODg0PEyAVExISEyccHhcgLikxMC4pLSwzOko+MzZGNywtQFdBRkxOUlNSMj5aYVpQYEpRUk//2wBDAQ4ODhMREyYVFSZPNS01T09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT0//wAARCAAYABgDASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwCaiiivGPaCiiigAooooAKKKKAP/9k=';
let fails = 0, n = 0;
const ok = (cond, label, extra) => { n++; if (cond) console.log('  ok  ' + label); else { fails++; console.log('FAIL  ' + label + (extra !== undefined ? '  → ' + JSON.stringify(extra).slice(0, 300) : '')); } };
const mk = (tok, dev) => async (m, p, b) => {
  const h = { 'content-type': 'application/json', 'x-dev': dev }; if (tok) h.authorization = 'Bearer ' + tok;
  const r = await fetch(BASE + p, { method: m, headers: h, body: b ? JSON.stringify(b) : undefined });
  const t = await r.text(); let j = {}; try { j = JSON.parse(t); } catch (e) {}
  return { s: r.status, j, t };
};
const sleep = ms => new Promise(r => setTimeout(r, ms));
const prod = (id, n, p, more) => ({ coll: 'products', id, data: Object.assign({ id, n, ne: '', cat: 'pot', p, o: 0, ps: 0, os: 0, imgs: [IMG], sup: 'M001', sku: 'M001-' + id, pub: 'EB' + id.replace(/\D/g, ''), custom: true, ret: 'sealed', d: 'وصف', specs: [], kw: '', sizes: null, brand: 'ماركة سرية', showBrand: false, w: 0.5, orig: 'tr' }, more || {}) });

async function main(){
  const anon = mk('', 'smoke-anon-device-1');
  let r = await anon('GET', '/healthz'); ok(r.s === 200 && r.j.ok, 'الخادم يعمل');

  /* ---- المالك والإعداد ---- */
  r = await anon('POST', '/api/login', { phone: OWNER, pass: OWNER_PASS }); ok(r.s === 200 && r.j.token, 'دخول المالك', r.j);
  const owner = mk(r.j.token, 'smoke-owner-device');
  r = await owner('POST', '/api/sync', { changes: [{ coll: 'kv', id: 'set', data: { rate: 100, supComm: { M001: 12, bad: 500 } } }, { coll: 'kv', id: 'sups', data: { M001: 'مورد سري' } },
    prod('u1001', 'مقلاة هوائية', 10), prod('u1002', 'خلاط كهربائي', 8, { brand: 'ظاهرة', showBrand: true }), prod('u1003', 'منتج مخفي', 5, { hid: true }),
    prod('u1004', 'تيشيرت قطن', 6, { colors: [['أبيض', '#ffffff', IMG], ['أسود', '#000000', IMG]] })] });
  ok(r.s === 200 && r.j.docs && !r.j.docs.some(d => d.rejected), 'المالك يحفظ الإعدادات والمنتجات', r.j);

  /* ---- ما يصل للزائر ---- */
  r = await anon('GET', '/api/boot');
  const docs = r.j.docs || [], P = id => (docs.find(d => d.coll === 'products' && d.id === id) || {}).data;
  ok(P('u1001') && P('u1001').sup === undefined && P('u1001').sku === undefined && P('u1001').brand === undefined, 'المورد والرمز الداخلي والماركة المخفية لا تصل للزائر', P('u1001'));
  ok(P('u1002') && P('u1002').brand === 'ظاهرة', 'الماركة المعلنة تظهر');
  ok(P('u1001') && P('u1001').orig === undefined, 'بلد المنشأ لا يصل للزائر', P('u1001') && P('u1001').orig);
  ok(P('u1003') && P('u1003').hid === true && P('u1003').d === undefined, 'المنتج المخفي يصل مختصرًا وموسومًا', P('u1003'));
  ok(P('u1004') && Array.isArray(P('u1004').colors) && P('u1004').colors.length === 2 && /^\/img\//.test(P('u1004').colors[0][2]), 'ألوان المنتج تُحفظ بصورها', P('u1004') && P('u1004').colors);
  const set = (docs.find(d => d.coll === 'kv' && d.id === 'set') || {}).data || {}, sups = (docs.find(d => d.coll === 'kv' && d.id === 'sups') || {}).data;
  ok(set.supComm === undefined && set.myComm === undefined, 'عمولات الموردين لا تصل للزائر', set.supComm);
  ok(!sups || !Object.keys(sups).length, 'أسماء الموردين لا تصل للزائر', sups);
  ok(!docs.some(d => d.coll === 'users'), 'لا حسابات في بيانات الزائر');
  ok(!/مورد سري|ماركة سرية|M001/.test(r.t), 'لا أثر لاسم المورد أو رمزه في رد الزائر');

  /* ---- روابط المشاركة ---- */
  r = await anon('GET', '/p/EB1001'); ok(r.s === 200 && /og:title" content="[^"]*مقلاة هوائية/.test(r.t) && /og:image" content="https?:\/\/[^"]+\/img\//.test(r.t), 'رابط المنتج يفتح بعنوان وصورة معاينة');
  r = await anon('GET', '/p/EB1003'); ok(r.s === 404 && /noindex/.test(r.t), 'رابط المنتج المخفي: غير متوفر', r.s);
  r = await anon('GET', '/p/NOPE999'); ok(r.s === 404, 'رابط منتج غير موجود: 404', r.s);
  r = await anon('GET', '/o/EB-1001'); ok(r.s === 200 && /noindex/.test(r.t), 'رابط الطلب يفتح التطبيق');
  r = await anon('GET', '/sitemap.xml'); ok(r.s === 200 && /\/p\/EB1001/.test(r.t) && !/EB1003/.test(r.t), 'خريطة الموقع تضم المنتجات الظاهرة فقط');
  r = await anon('GET', '/'); ok(r.s === 200 && /og:image/.test(r.t) && !/نسخة تجريبية/.test(r.t.replace(/<script[\s\S]*?<\/script>/g, '')), 'الصفحة الرئيسية بوصف ومعاينة وبلا نص تجريبي');

  /* ---- الزبون والطلب ---- */
  r = await anon('POST', '/api/cust/register', { phone: '0944000111', name: 'زبون تجريبي', pass: 'abcdef', dob: '1990-02-30' }); ok(r.s >= 400, 'تاريخ ميلاد غير صحيح (30 شباط) يُرفض', r.s);
  r = await anon('POST', '/api/cust/register', { phone: '0944000111', name: 'زبون تجريبي', pass: 'abcdef', dob: '1990-03-15' }); ok(r.s === 200 && r.j.token, 'تسجيل زبون', r.j);
  const cust = mk(r.j.token, 'smoke-cust-device-1');
  const order = items => ({ name: 'زبون تجريبي', phone: '0944000111', area: 'dana', addr: 'شارع تجريبي قرب الدوار', items, pay: 'cod' });
  r = await cust('POST', '/api/orders', order([{ id: 'u1003', q: 1 }])); ok(r.s >= 400, 'المنتج المخفي لا يُطلب', r.s);
  r = await cust('POST', '/api/orders', Object.assign(order([{ id: 'u1001', q: 2, ps: 1 }, { id: 'u1004', q: 1, ci: 1 }]), { total: 1, status: 'done', depOk: true }));
  const o = r.j.order || {}; ok(r.s === 200 && /^EB-\d+$/.test(o.no || '') && o.total >= 2600 && o.status !== 'done', 'الطلب يُسعَّر على الخادم ورقمه يبدأ بـ EB', r.j);
  const NO = o.no;
  ok(o.area === 'idlib', 'رمز المنطقة القديم (الدانا) يُقرأ بمحافظته إدلب', o.area);
  ok(o.code === undefined && !o.dep && !o.conf && o.status === 'new', 'طلب صغير: بلا رمز استلام وبلا عربون ويبدأ فورًا', { code: o.code, dep: o.dep, st: o.status });
  r = await anon('GET', '/api/boot'); ok(!(r.j.docs || []).some(d => d.coll === 'orders'), 'الزائر لا يرى طلبات غيره');

  /* ---- التوصيل لكل سوريا والطلب الكبير ---- */
  r = await cust('POST', '/api/orders', Object.assign(order([{ id: 'u1004', q: 1 }]), { area: 'hasaka', addr: 'الحسكة، حي تجريبي قرب الدوار' }));
  ok(r.s === 200 && r.j.order && r.j.order.area === 'hasaka' && r.j.order.shipDays === '4-6' && r.j.order.shipTbd === false && r.j.order.ship === 250, 'المنطقة الشرقية تُقبل ومدتها 4 إلى 6 أيام، وأجرة الطرد الصغير 2.5$ لكل سوريا', r.j.order && { a: r.j.order.area, d: r.j.order.shipDays, t: r.j.order.shipTbd });
  r = await cust('POST', '/api/orders', Object.assign(order([{ id: 'u1004', q: 1 }]), { area: 'tartus', addr: 'طرطوس، شارع تجريبي قرب الكورنيش' }));
  ok(r.s === 200 && r.j.order && r.j.order.shipDays === '2-4', 'باقي المحافظات تُقبل ومدتها 2 إلى 4 أيام', r.j.order && r.j.order.shipDays);
  r = await cust('POST', '/api/orders', Object.assign(order([{ id: 'u1004', q: 1 }]), { area: 'mars' })); ok(r.s >= 400, 'محافظة غير معروفة تُرفض', r.s);
  r = await cust('POST', '/api/orders', order([{ id: 'u1001', q: 6 }]));
  const big = r.j.order || {};
  ok(r.s === 200 && big.total === 6250 && big.ship === 250 && big.dep === 0 && big.conf === true && big.status === 'dep', 'طلب فوق 50 دولارًا: بلا عربون وينتظر تأكيد واتساب', { total: big.total, dep: big.dep, conf: big.conf, st: big.status });
  r = await cust('POST', '/api/orders', order([{ id: 'u1001', q: 5 }]));
  ok(r.s === 200 && r.j.order.total === 5250 && !r.j.order.conf && r.j.order.status === 'new', 'طلب بقيمة 50 دولارًا تمامًا لا يحتاج تأكيدًا', r.j.order && { total: r.j.order.total, conf: r.j.order.conf });

  /* ---- الفريق ---- */
  r = await owner('POST', '/api/users', { phone: '0955000001', role: 'staff', name: 'موظف تجريبي' }); const inv = r.j.code;
  r = await anon('POST', '/api/accept', { phone: '0955000001', code: inv, pass: 'short1' }); ok(r.s >= 400, 'كلمة سر الفريق الأقصر من 8 تُرفض', r.s);
  r = await anon('POST', '/api/accept', { phone: '0955000001', code: inv, pass: 'Staff-pass-2026' }); ok(r.s === 200 && r.j.token, 'الموظف يقبل الدعوة', r.j);
  const staff = mk(r.j.token, 'smoke-staff-device');
  r = await staff('POST', '/api/sync', { changes: [{ coll: 'orders', id: NO, data: { status: 'prep', total: 1, ptsUsed: 9999, uid: '0999999999', items: [] } }] });
  let so = (await owner('GET', '/api/boot')).j.docs.find(d => d.coll === 'orders' && d.id === NO).data;
  ok(so.status === 'prep' && so.total === o.total && !so.ptsUsed && so.uid === '0944000111' && so.items.length === 2, 'الموظف يغيّر الحالة فقط، لا المبالغ ولا النقاط', { st: so.status, total: so.total, pts: so.ptsUsed });
  r = await staff('POST', '/api/sync', { changes: [{ coll: 'kv', id: 'set', data: { rate: 1 } }] });
  ok((((await anon('GET', '/api/boot')).j.docs.find(d => d.coll === 'kv' && d.id === 'set') || {}).data || {}).rate === 100, 'الموظف لا يغيّر سعر الصرف');
  r = await owner('GET', '/api/boot'); const users = r.j.docs.filter(d => d.coll === 'users');
  ok(users.length && !users.some(u => u.data.role === 'cust'), 'الزبائن لا يظهرون في قائمة الفريق', users.map(u => u.data.role));
  r = await owner('POST', '/api/users/delete', { phone: '0944000111' }); ok(r.s >= 400, 'حذف زبون من مسار الفريق يُرفض', r.s);
  r = await cust('POST', '/api/sync', { changes: [{ coll: 'products', id: 'u1001', data: { p: 0.01 } }, { coll: 'orders', id: NO, data: { total: 1, status: 'done' } }] });
  so = (await owner('GET', '/api/boot')).j.docs.find(d => d.coll === 'orders' && d.id === NO).data;
  ok(so.total === o.total && so.status === 'prep', 'الزبون لا يغيّر السعر ولا حالة طلبه');

  /* ---- الطلب الكبير: الموظف يسجّل تأكيد الزبون ---- */
  r = await staff('POST', '/api/sync', { changes: [{ coll: 'orders', id: big.no, data: { status: 'new', depOk: true } }] });
  const bo = (await owner('GET', '/api/boot')).j.docs.find(d => d.coll === 'orders' && d.id === big.no).data;
  ok(bo.status === 'new' && bo.depOk === true && bo.total === 6250, 'الموظف يسجّل تأكيد واتساب فيبدأ تجهيز الطلب الكبير', { st: bo.status, ok: bo.depOk });

  /* ---- دور المندوب أُلغي ---- */
  r = await owner('POST', '/api/users', { phone: '0955000002', role: 'courier', name: 'مندوب تجريبي' }); ok(r.s >= 400, 'دور المندوب أُلغي: لا يُضاف مندوب', r.s);
  r = await owner('POST', '/api/users', { phone: '0955000003', role: 'agent', name: 'وكيل تجريبي' }); ok(r.s >= 400, 'دور وكيل المركز أُلغي', r.s);

  /* ---- شركة الشحن: رقم الشحنة والوصول والحوالة ---- */
  r = await staff('POST', '/api/orders/' + NO + '/deliver', {}); ok(r.s === 422, 'لا يُسجَّل وصول طلب لم يُسلَّم لشركة الشحن', r.s);
  await staff('POST', '/api/sync', { changes: [{ coll: 'orders', id: NO, data: { status: 'way', trk: 'SH-778812', carrierName: 'شركة شحن تجريبية' } }] });
  r = await cust('GET', '/api/boot'); const cw = ((r.j.docs || []).find(d => d.coll === 'orders' && d.id === NO) || {}).data || {};
  ok(cw.status === 'way' && cw.trk === 'SH-778812' && cw.code === undefined, 'الزبون يرى رقم الشحنة في طلبه', { st: cw.status, trk: cw.trk });
  r = await cust('POST', '/api/orders/' + NO + '/deliver', {}); ok(r.s === 403, 'الزبون لا يسجّل وصول طلبه بنفسه', r.s);
  r = await staff('POST', '/api/orders/' + NO + '/deliver', {});
  ok(r.s === 200 && r.j.order.status === 'done' && r.j.order.payRec.by === 'ship' && r.j.order.payRec.amt === String(o.total), 'الموظف يسجّل وصول الشحنة بلا رمز، والمبلغ في ذمة شركة الشحن', r.j.order && r.j.order.payRec);
  r = await staff('POST', '/api/orders-remit', { nos: [NO, big.no] });
  so = (await owner('GET', '/api/boot')).j.docs.find(d => d.coll === 'orders' && d.id === NO).data;
  ok(r.s === 200 && r.j.nos.length === 1 && so.payRec.handed > 0, 'تسجيل وصول الحوالة يُقفل ذمة الطلبات المسلَّمة فقط', r.j);

  /* ---- الإرجاع ---- */
  r = await cust('POST', '/api/create/returns', { order: NO, item: 'u1002', qty: 1, reason: 'غيّرت رأيي', type: 'rf', refund: 999999 }); ok(r.s >= 400, 'إرجاع قطعة ليست في الطلب يُرفض', r.s);
  r = await cust('POST', '/api/create/returns', { order: NO, item: 'u1001', qty: 5, reason: 'غيّرت رأيي', type: 'rf', refund: 999999 }); ok(r.s >= 400, 'إرجاع كمية أكبر من المطلوب يُرفض', r.s);
  r = await cust('POST', '/api/create/returns', { order: NO, item: 'u1001', qty: 1, reason: 'غيّرت رأيي', type: 'rf', refund: 999999 }); ok(r.s >= 400 && /المعيبة/.test(r.j.error || ''), 'القطعة السليمة لا يُعاد مبلغها (تبديل فقط)', r.j);
  r = await cust('POST', '/api/create/returns', { order: NO, item: 'u1001', qty: 1, reason: 'فيها عيب أو كسر', type: 'rf', refund: 999999, share: -5 });
  ok(r.s === 200 && r.j.doc && r.j.doc.refund > 0 && r.j.doc.refund <= 1000, 'مبلغ الإرجاع يحسبه الخادم', r.j);
  const RNO = r.j.doc && r.j.doc.no;
  r = await anon('POST', '/api/create/returns', { order: NO, item: 'u1001', qty: 1, reason: 'غيّرت رأيي', type: 'rf' }); ok(r.s >= 400, 'الغريب لا يطلب إرجاع طلب غيره', r.s);
  r = await staff('POST', '/api/sync', { changes: [{ coll: 'returns', id: RNO, data: { st: 'ok', refund: 999999 } }] });
  const rd = ((await owner('GET', '/api/boot')).j.docs.find(d => d.coll === 'returns' && d.id === RNO) || {}).data || {};
  ok(rd.st === 'ok' && rd.refund <= 1000, 'الموظف يوافق على الإرجاع دون تغيير المبلغ', rd);

  /* ---- التقييم ---- */
  r = await cust('POST', '/api/review', { pid: 'u1001', stars: 5, text: 'ممتاز ووصل بسرعة' }); ok(r.s === 200, 'الزبون يقيّم ما استلمه', r.j);
  r = await anon('GET', '/api/boot'); ok(!/0944000111/.test(r.t), 'رقم هاتف صاحب التقييم لا يصل للزائر');

  /* ---- قفل الدخول ---- */
  const evil = mk('', 'smoke-evil-device');
  for (let i = 0; i < 7; i++) r = await evil('POST', '/api/login', { phone: '0955000001', pass: 'wrong-' + i });
  ok(r.s === 429, 'محاولات دخول خاطئة كثيرة تُقفل لصاحبها', r.s);

  /* ---- 17 كانون الأول 2026: أحجام الطرود، طريقتا البيع، خارج سوريا، وعدم تكرار الطلب ---- */
  r = await owner('POST', '/api/sync', { changes: [prod('u1010', 'غسالة 7 كغ', 300, { pk: 'l', sm: 'markup', sc: 260, nofree: true }), prod('u1011', 'قميص قطن', 20, { pk: 'm' })] });
  ok(r.s === 200 && !(r.j.docs || []).some(d => d.rejected), 'المالك يحفظ حجم الطرد وطريقة البيع', r.j);
  r = await anon('GET', '/api/boot');
  const P2 = id => ((r.j.docs || []).find(d => d.coll === 'products' && d.id === id) || {}).data || {};
  ok(P2('u1010').pk === 'l' && P2('u1010').sm === undefined && P2('u1010').sc === undefined && !/"sc":260/.test(r.t), 'حجم الطرد يصل للزبون، وطريقة البيع وسعر المورد لا يصلان', P2('u1010'));
  const cust2r = await anon('POST', '/api/cust/register', { phone: '0944000333', name: 'زبون ثانٍ', pass: 'abcdef', dob: '1991-04-10' });
  const cust2 = mk(cust2r.j.token, 'smoke-cust-device-2');
  const order2 = (items, more) => Object.assign({ name: 'زبون ثانٍ', phone: '0944000333', area: 'homs', addr: 'حمص، حي تجريبي قرب الساعة', items, pay: 'cod' }, more || {});
  r = await cust2('POST', '/api/orders', order2([{ id: 'u1011', q: 1 }, { id: 'u1001', q: 1 }]));
  ok(r.s === 200 && r.j.order.ship === 450, 'أجرة الطلب = أجرة أكبر طرد في السلة (وسط 4.5$)', r.j.order && r.j.order.ship);
  r = await cust2('POST', '/api/orders', order2([{ id: 'u1010', q: 1 }]));
  ok(r.s === 200 && r.j.order.ship === 1000 && r.j.order.conf === true, 'غسالة: أجرة 10$ والطلب الكبير ينتظر التأكيد', r.j.order && { s: r.j.order.ship, c: r.j.order.conf });
  const KEY = 'smoke-key-0123456789abcdef';
  r = await cust2('POST', '/api/orders', order2([{ id: 'u1011', q: 1 }], { key: KEY })); const firstNo = r.j.order && r.j.order.no;
  r = await cust2('POST', '/api/orders', order2([{ id: 'u1011', q: 1 }], { key: KEY }));
  ok(r.s === 200 && firstNo && r.j.order.no === firstNo, 'إعادة إرسال الطلب بالرمز نفسه لا تنشئ طلبًا ثانيًا', { a: firstNo, b: r.j.order && r.j.order.no });
  r = await cust2('POST', '/api/orders', order2([{ id: 'u1011', q: 1 }], { area: 'abroad', phone: '+49 151 2345 6789', addr: 'Berlin, Sonnenallee 12, 12045' }));
  ok(r.s >= 400, 'طلب خارج سوريا بلا اسم البلد يُرفض', r.s);
  r = await cust2('POST', '/api/orders', order2([{ id: 'u1011', q: 1 }], { area: 'abroad', country: 'ألمانيا', phone: '+49 151 2345 6789', addr: 'Berlin, Sonnenallee 12, 12045', pay: 'sham' }));
  ok(r.s === 200 && r.j.order.abroad === true && r.j.order.ship === 0 && r.j.order.shipTbd === false && r.j.order.conf === true && r.j.order.status === 'dep' && r.j.order.pay === 'cod' && r.j.order.country === 'ألمانيا',
    'خارج سوريا: بلا أجرة شحن، وينتظر الاتفاق على واتساب', r.j.order && { ab: r.j.order.abroad, s: r.j.order.ship, c: r.j.order.conf, st: r.j.order.status });
  r = await anon('POST', '/api/cust/register', { phone: '+49 151 9999 8888', name: 'زبون ألمانيا', pass: 'abcdef', dob: '1988-01-20', country: 'ألمانيا', area: 'abroad' });
  ok(r.s === 200 && r.j.me && r.j.me.country === 'ألمانيا', 'تسجيل زبون خارج سوريا برقم دولي', r.j);
  r = await anon('POST', '/api/cust/register', { phone: '+49 151 7777 6666', name: 'رقم دولي بلا بلد', pass: 'abcdef', dob: '1988-01-20' });
  ok(r.s >= 400, 'رقم دولي بلا تحديد «خارج سوريا» يُرفض', r.s);
  r = await anon('GET', '/api/chat'); ok(r.s === 200 && r.j.on === false, 'مزوّد الذكاء الاصطناعي لشيخ الكار مطفأ افتراضيًا', r.j);
  r = await cust2('POST', '/api/track/' + firstNo, {}); ok(r.s === 200 && r.j.off === true, 'تتبّع الشحنة عبر API مطفأ إلى أن يُضبط', r.j);
  r = await owner('GET', '/api/ops/report'); ok(r.s === 200 && /تقرير الخادم/.test(r.j.text || ''), 'التقرير اليومي للخادم يعمل', r.j);

  /* ---- البند 58: طلب بلا كلمة سر، ثم حساب اختياري يُربط بالطلب ---- */
  const guest = mk('', 'smoke-guest-device-58'), other = mk('', 'smoke-other-device-58');
  r = await guest('POST', '/api/orders', { name: 'زائر بلا حساب', phone: '0944000558', area: 'homs', addr: 'حي تجريبي قرب الجامع', items: [{ id: 'u1001', q: 1 }], pay: 'cod' });
  const gNo = (r.j.order || {}).no;
  ok(r.s === 200 && gNo && !r.j.token && !(r.j.order || {}).uid, 'الزائر يطلب بلا كلمة سر وبلا تاريخ ميلاد', r.j);
  r = await other('POST', '/api/orders/' + gNo + '/claim', { pw: 'abcdef', dob: '1991-04-12' }); ok(r.s === 404, 'جهاز آخر لا يستطيع ربط طلب غيره بحساب', r.s);
  r = await guest('POST', '/api/orders/' + gNo + '/claim', { pw: '123', dob: '1991-04-12' }); ok(r.s >= 400 && r.s !== 404, 'الحساب بعد الطلب يرفض كلمة سر قصيرة', r.s);
  r = await guest('POST', '/api/orders/' + gNo + '/claim', { pw: 'abcdef', dob: '1991-04-12' });
  ok(r.s === 200 && r.j.token && r.j.me && r.j.me.phone === '0944000558' && r.j.linked === 1, 'الحساب بعد الطلب يُنشأ ويُربط به الطلب', r.j);
  const g2 = mk(r.j.token, 'smoke-guest-newphone-58');
  r = await g2('GET', '/api/boot'); ok(r.s === 200 && new RegExp(gNo).test(r.t), 'صاحب الحساب يرى طلبه من جهاز آخر', r.s);
  r = await guest('POST', '/api/orders/' + gNo + '/claim', { pw: 'abcdef', dob: '1991-04-12' }); ok(r.s >= 400, 'الطلب المربوط بحساب لا يُربط مرة ثانية', r.s);

  /* ---- قص الخلفية ---- */
  r = await anon('POST', '/api/img/cutout', { rgb: 'AAAA' }); ok(r.s === 401 || r.s === 403, 'قص الخلفية للفريق فقط', r.s);
  r = await owner('POST', '/api/img/cutout', { rgb: 'AAAA' }); ok(r.s === 422, 'قص الخلفية يرفض صورة غير صالحة', r.s);
  r = await owner('POST', '/api/img/cutout', { rgb: Buffer.alloc(320 * 320 * 3, 128).toString('base64') });
  ok((r.s === 200 && Buffer.from(r.j.mask || '', 'base64').length === 320 * 320) || r.s === 503, 'قص الخلفية: قناع صحيح، أو غير متاح دون النموذج (' + r.s + ')', r.s);

  /* ---- صور الغرباء ---- */
  r = await anon('POST', '/api/create/requests', { name: 'x', phone: '0944000222', text: 'طلب بصورة ليست صورة', photo: 'data:image/jpeg;base64,' + Buffer.from('<script>alert(1)</script>').toString('base64') });
  ok(r.s >= 400 || !(r.j.doc && /^\/img\//.test(r.j.doc.photo || '')), 'ملف ليس صورة لا يُخزَّن كصورة', r.j);
}

(async () => {
  let child = null;
  if (!process.env.SMOKE_BASE){
    child = spawn(process.execPath, [path.join(__dirname, '..', 'index.js')], { env: Object.assign({}, process.env, { PORT, NODE_ENV: 'production', OWNER_PHONE: OWNER, OWNER_PASSWORD: OWNER_PASS }), stdio: ['ignore', 'inherit', 'inherit'] });
    let up = false;
    for (let i = 0; i < 60 && !up; i++){ await sleep(500); try { up = (await fetch(BASE + '/healthz')).ok; } catch (e) {} }
    if (!up){ console.log('FAIL  الخادم لم يبدأ'); child.kill(); process.exit(1); }
  }
  try { await main(); } catch (e) { fails++; console.log('FAIL  خطأ غير متوقع: ' + (e && e.stack || e)); }
  if (child) child.kill();
  console.log('\n' + (fails ? 'فشل ' + fails + ' من ' + n : 'نجحت كل الفحوص: ' + n));
  process.exit(fails ? 1 : 0);
})();
