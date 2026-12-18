/* إيبلا شوب · إضافات النسخة النهائية على الخادم:
   حسابات الزبائن (تاريخ الميلاد، العناوين، طريقة الدفع)، النقاط ودعوة الأصدقاء، سحب يوم الميلاد،
   أجور الشحن وخصم شام كاش، التقييمات والأسئلة، اقتراحات الموردين، وحذف الحساب. */
'use strict';
const crypto = require('crypto');
const SHIP = require('../source/src/ship.js');

const LOY_DEF = { on: false, refPts: 25, minUsd: 10, orderPts: 5, blockPts: 100, blockUsd: 10, expDays: 90 };
const RET_DAYS = 3;
/* الجملة: لا تبديل ولا إرجاع إلا لبضاعة معيبة أو مخالفة للمواصفات المتفق عليها، وعندها يتحمل إيبلا شوب جملة الكلفة */
const FAULT = { 'فيها عيب أو كسر': 'ebla', 'وصلني بالخطأ': 'ebla', 'مخالفة للمواصفات المتفق عليها': 'ebla' };

module.exports = function (C) {
  const { app, q, getDoc, putDoc, listDocs, kv, auth, bad, wrap, notify, hashPass, checkPass, newSession, throttled, liftImages, nextNum, L, safeImg, ipFlood, serial, audit, note } = C;
  const syp = (usd, rate) => Math.round((Number(usd) || 0) * rate / 10) * 10;
  const loyOf = set => Object.assign({}, LOY_DEF, (set && set.loy) || {});
  const clean = d => { if (!d) return d; const o = Object.assign({}, d); delete o._dev; delete o._deleted; return o; };

  /* ---------- points ---------- */
  function balance(u, now){ now = now || Date.now(); return (u.pts || []).reduce((s, e) => s + (e.exp > now ? e.left : 0), 0); }
  function addPts(u, n, why, ref, set){
    const loy = loyOf(set), at = Date.now();
    u.pts = (u.pts || []).filter(e => e.left > 0 && e.exp > at - 30 * 86400000).slice(-200);
    u.pts.push({ n, left: n, at, exp: at + loy.expDays * 86400000, why, ref: ref || '' });
    u.log = (u.log || []).concat([{ n, at, why, ref: ref || '' }]).slice(-40);
  }
  function spend(u, n){
    const now = Date.now(); let need = n;
    (u.pts || []).filter(e => e.exp > now && e.left > 0).sort((a, b) => a.exp - b.exp).forEach(e => { const t = Math.min(e.left, need); e.left -= t; need -= t; });
    u.log = (u.log || []).concat([{ n: -n, at: now, why: 'use' }]).slice(-40);
  }
  function custPublic(u){
    const now = Date.now();
    const soon = (u.pts || []).filter(e => e.left > 0 && e.exp > now && e.exp < now + 7 * 86400000).reduce((s, e) => s + e.left, 0);
    return { phone: u.phone, name: u.name, role: 'cust', nick: u.nick || '', email: u.email || '', dob: u.dob || '', country: u.country || '', addrs: u.addrs || [], defAddr: u.defAddr || '',
      pay: 'cod', favs: u.favs || [], notif: u.notif || 'wa', tg: u.tg || '', refCode: '', pts: 0, soon: 0, log: [], active: !!u.pass,
      tr: trOf(u), shop: u.shop || '', act: u.act || '', city: u.city || '' };
  }
  /* حالة حساب التاجر: pending بانتظار المراجعة، ok معتمد، rej مرفوض، stop موقوف. النوع: local داخل سوريا أو export خارجها. الإدارة وحدها تحددهما */
  function trOf(u){
    const t = (u && u.tr) || {};
    return { st: ['pending', 'ok', 'rej', 'stop'].includes(t.st) ? t.st : 'pending', kind: t.kind === 'export' ? 'export' : 'local', at: Number(t.at) || 0 };
  }
  C.custPublic = custPublic; C.trOf = trOf;

  /* ---------- customer accounts ---------- */
  function dobOk(s){
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(s || ''))) return false;
    const d = new Date(s + 'T00:00:00Z'), y = d.getUTCFullYear(), now = new Date().getUTCFullYear();
    /* تاريخ حقيقي فقط: 30 شباط وأمثاله يرفضه التحويل العكسي */
    return !isNaN(d) && d.toISOString().slice(0, 10) === s && y > now - 110 && y < now - 5;
  }
  async function newRefCode(){
    for (let i = 0; i < 20; i++){
      const c = crypto.randomBytes(4).toString('base64').replace(/[^A-Z0-9]/gi, '').toUpperCase().slice(0, 6);
      if (c.length < 6) continue;
      const r = await q("select 1 from docs where coll='users' and data->>'refCode'=$1", [c]);
      if (!r.rows.length) return c;
    }
    return 'R' + Date.now().toString(36).toUpperCase().slice(-5);
  }
  async function refOwner(code){
    if (!code) return null;
    const r = await q("select id from docs where coll='users' and not deleted and data->>'refCode'=$1", [String(code).trim().toUpperCase().slice(0, 8)]);
    return r.rows[0] ? r.rows[0].id : null;
  }
  async function createCust(b){
    const phone = L.normPhone(b.phone), name = String(b.name || '').trim().slice(0, 60), pass = String(b.pass || '');
    if (name.length < 2) return { error: 'اكتب الاسم' };
    const country = String(b.country || '').trim().slice(0, 40), abroad = country.length >= 2 || b.area === L.ABROAD;
    /* خارج سوريا: رقم دولي (8 إلى 15 رقمًا). داخل سوريا: 09 أو الرقم التركي 05 */
    if (abroad ? !/^[1-9]\d{7,14}$/.test(phone) && !/^09\d{8}$/.test(phone) && !/^05\d{9}$/.test(phone) : !/^09\d{8}$/.test(phone) && !/^05\d{9}$/.test(phone)) return { error: abroad ? 'اكتب رقمك مع رمز البلد' : 'رقم الهاتف غير صحيح' };
    if (pass.length < 6) return { error: 'كلمة السر 6 أحرف على الأقل' };
    const shop = String(b.shop || '').trim().slice(0, 80), act = String(b.act || '').trim().slice(0, 80), city = String(b.city || '').trim().slice(0, 60);
    if (shop.length < 2) return { error: 'اكتب اسم المحل أو الشركة' };
    if (city.length < 2) return { error: 'اكتب المدينة' };
    const old = await getDoc('users', phone);
    if (old && !old._deleted && old.pass) return { error: 'هذا الرقم له حساب، سجّل الدخول بكلمة السر' };
    if (old && !old._deleted && old.role !== 'cust') return { error: 'هذا الرقم مسجّل لفريق إيبلا شوب' };
    const refBy = await refOwner(b.ref);
    const u = { phone, name, role: 'cust', pass: hashPass(pass), shop, act, city, tr: { st: 'pending', kind: abroad ? 'export' : 'local', at: Date.now() }, refBy: refBy && refBy !== phone ? refBy : '', created: Date.now(), pts: [], log: [] };
    if (abroad) u.country = country || 'خارج سوريا';
    if (b.addr && b.area) u.addrs = [{ id: 'a1', label: 'البيت', area: String(b.area).slice(0, 20), addr: String(b.addr).slice(0, 200) }], u.defAddr = 'a1';
    await putDoc('users', phone, u);
    return { user: u };
  }
  app.post('/api/cust/register', wrap(async (req, res) => {
    if (throttled('reg:' + (req.dev || req.ip)) || ipFlood(req, 'reg', 30)) return bad(res, 'محاولات كثيرة، انتظر قليلًا', 429);
    const r = await createCust(req.body || {});
    if (r.error) return bad(res, r.error);
    await notify('تاجر جديد بانتظار الموافقة: ' + r.user.name + ' · ' + r.user.shop + ' · ' + (r.user.country || 'داخل سوريا') + ' · ' + r.user.city + ' · ' + r.user.phone);
    res.json({ token: await newSession(r.user), me: custPublic(r.user) });
  }));
  /* الإدارة توافق على التاجر أو ترفضه أو توقفه، وتحدد نوعه (محلي أو تصدير). بعدها فقط تصله الأسعار */
  app.post('/api/custs/tr', wrap((req, res) => serial(async () => {
    const me = await auth(req); if (!me || !['owner', 'staff'].includes(me.role)) return bad(res, 'غير مسموح', 403);
    const b = req.body || {}, u = await getDoc('users', L.normPhone(b.phone));
    if (!u || u._deleted || u.role !== 'cust') return bad(res, 'التاجر غير موجود');
    const old = trOf(u), st = ['pending', 'ok', 'rej', 'stop'].includes(b.st) ? b.st : old.st, kind = b.kind === 'export' || b.kind === 'local' ? b.kind : old.kind;
    u.tr = { st, kind, at: Date.now(), by: me.phone };
    await putDoc('users', u.phone, clean(u));
    const KT = { local: 'محلي (داخل سوريا)', export: 'تصدير' }, ST = { ok: 'وافق على', rej: 'رفض', stop: 'أوقف', pending: 'أعاد للمراجعة' };
    await audit(me, (ST[st] || st) + ' حساب تاجر', u.phone, u.name + ' · ' + (u.shop || '') + ' · ' + KT[kind]);
    if (st === 'ok' && old.st !== 'ok') await note('', u.phone, 'تمت الموافقة على حسابك كتاجر ' + (kind === 'export' ? 'تصدير' : 'محلي') + '. صارت الأسعار ظاهرة لك ويمكنك الطلب الآن', 'acct', '');
    if (st !== 'ok' && old.st === 'ok') await note('', u.phone, 'حسابك متوقف مؤقتًا عن الطلب. راسلنا عبر واتساب للتفاصيل', 'acct', '');
    res.json({ tr: trOf(u) });
  })));
  /* البند 58 (17 كانون الأول 2026): الطلب بلا كلمة سر. بعد الطلب يستطيع الزائر إنشاء حساب اختياري يُربط به طلبه.
     لا يُقبل إلا من الجهاز الذي أنشأ الطلب، وبرقم الطلب نفسه واسمه، فلا يستطيع أحد أخذ طلب غيره. */
  app.post('/api/orders/:no/claim', wrap((req, res) => serial(async () => {
    const me = await auth(req);  /* يضبط req.dev أيضًا */
    if (me) return bad(res, 'أنت مسجّل الدخول');
    if (throttled('claim:' + (req.dev || req.ip)) || ipFlood(req, 'reg', 30)) return bad(res, 'محاولات كثيرة، انتظر قليلًا', 429);
    const o = await getDoc('orders', String(req.params.no).slice(0, 20));
    if (!o || o._deleted || !req.dev || o._dev !== req.dev) return bad(res, 'الطلب غير موجود', 404);
    if (o.uid) return bad(res, 'هذا الطلب مربوط بحساب، سجّل الدخول بكلمة السر');
    const b = req.body || {};
    const r = await createCust({ phone: o.phone, name: o.name, pass: b.pw, dob: b.dob, ref: b.ref, area: o.area, addr: o.addr, country: o.country });
    if (r.error) return bad(res, r.error);
    /* كل طلبات الزائر من هذا الجهاز وبهذا الرقم تصير في حسابه */
    const mine = (await listDocs('orders')).filter(x => x.dev === req.dev && !x.data.uid && L.normPhone(x.data.phone) === r.user.phone);
    for (const x of mine){ x.data.uid = r.user.phone; await putDoc('orders', x.id, clean(x.data)); }
    if (r.user.refBy) await notify('زبون جديد ' + r.user.name + ' سجّل بدعوة من ' + r.user.refBy);
    res.json({ token: await newSession(r.user), me: custPublic(r.user), linked: mine.length });
  })));
  app.post('/api/cust/update', wrap((req, res) => serial(async () => {
    const me = await auth(req); if (!me || me.role !== 'cust') return bad(res, 'سجّل الدخول أولًا', 401);
    const b = req.body || {};
    if (typeof b.name === 'string' && b.name.trim().length >= 2) me.name = b.name.trim().slice(0, 60);
    ['nick', 'email', 'tg'].forEach(k => { if (typeof b[k] === 'string') me[k] = b[k].trim().slice(0, 80); });
    if (['wa', 'tg', 'em'].includes(b.notif)) me.notif = b.notif;
    if (['cod', 'sham'].includes(b.pay)) me.pay = b.pay;
    if (Array.isArray(b.addrs)) me.addrs = b.addrs.slice(0, 8).map((a, i) => ({ id: String(a.id || 'a' + (i + 1)).slice(0, 12), label: String(a.label || 'عنوان').slice(0, 30), area: String(a.area || '').slice(0, 20), addr: String(a.addr || '').slice(0, 200) })).filter(a => a.area);
    if (typeof b.defAddr === 'string') me.defAddr = b.defAddr.slice(0, 12);
    if (Array.isArray(b.favs)) me.favs = b.favs.filter(x => typeof x === 'string' && /^[\w-]{1,40}$/.test(x)).slice(0, 200);
    if (!me.dob && dobOk(b.dob)) me.dob = b.dob;
    await putDoc('users', me.phone, clean(me));
    res.json({ me: custPublic(me) });
  })));
  app.post('/api/cust/delete', wrap(async (req, res) => {
    const me = await auth(req); if (!me || me.role !== 'cust') return bad(res, 'سجّل الدخول أولًا', 401);
    if (!checkPass(String((req.body || {}).pass || ''), me.pass)) return bad(res, 'كلمة السر غير صحيحة', 401);
    await putDoc('users', me.phone, { phone: me.phone, role: 'cust', deletedAt: Date.now() }, null, true);
    await q('delete from sessions where uid=$1', [me.phone]);
    await notify('حذف زبون حسابه: ' + me.name);
    res.json({ ok: true });
  }));
  app.get('/api/custs', wrap(async (req, res) => {
    const me = await auth(req); if (!me || !['owner', 'staff'].includes(me.role)) return bad(res, 'غير مسموح', 403);
    const rows = (await listDocs('users')).filter(r => r.data.role === 'cust');
    res.json({ custs: rows.map(r => ({ phone: r.id, name: r.data.name, shop: r.data.shop || '', act: r.data.act || '', city: r.data.city || '', country: r.data.country || '', tr: trOf(r.data), pts: 0, created: r.data.created || 0 })).sort((a, b) => (a.tr.st === 'pending' ? 0 : 1) - (b.tr.st === 'pending' ? 0 : 1) || b.created - a.created) });
  }));
  app.post('/api/custs/reset', wrap(async (req, res) => {
    const me = await auth(req); if (!me || me.role !== 'owner') return bad(res, 'لصاحب المتجر فقط', 403);
    const u = await getDoc('users', L.normPhone((req.body || {}).phone));
    if (!u || u._deleted || u.role !== 'cust') return bad(res, 'الزبون غير موجود');
    const tmp = String(crypto.randomInt(100000, 1000000));
    u.pass = hashPass(tmp); await putDoc('users', u.phone, clean(u));
    await q('delete from sessions where uid=$1', [u.phone]);
    await audit(me, 'أعاد ضبط كلمة سر زبون', u.phone, u.name);
    res.json({ pass: tmp, name: u.name, phone: u.phone });
  }));

  /* ---------- order: shipping, Sham Cash discount, points, account ---------- */
  async function finalizeOrder(o, b, me, set, prods){
    const rate = o.rate, items = o.items.map(it => ({ p: prods[it.id], q: it.q }));
    const base = Math.max(0, o.sub - o.off);
    /* نوصل إلى كل سوريا: لا رفض لأي محافظة. إذا لم تُدخل أجرة المحافظة بعد تبقى الأجرة صفرًا وتُعلَّم «تُؤكَّد» (shipTbd) */
    const sq = SHIP.quote(items, set, { area: o.area, pay: o.pay, rate, sub: base, coupon: String(b.coupon || '').trim(), days: L.areaDays(o.area) });
    o.ship = sq.fee; o.shipCost = sq.cost; o.shipBy = sq.by || (sq.fee < sq.cost ? 'ebla' : ''); o.carrier = sq.carrier; o.shipDays = sq.days; o.shipTbd = !!sq.tbd;
    /* الجملة: أجرة الشحن تختلف بحجم الطلبية والوجهة، فتُكتب بعد الاتفاق مع التاجر (shipTbd) */
    o.ship = 0; o.shipCost = 0; o.shipBy = ''; o.shipTbd = !o.abroad;
    const sd = set.shamDisc || {};
    o.shamOff = 0;
    if (o.pay === 'sham' && sd.on && Number(sd.val) > 0 && (!sd.to || new Date().toISOString().slice(0, 10) <= sd.to) && base >= syp(sd.min || 0, rate)){
      o.shamOff = Math.min(base, sd.type === 'fix' ? syp(sd.val, rate) : Math.round(base * Number(sd.val) / 100 / 10) * 10);
    }
    let user = me && me.role === 'cust' ? me : null, token = '';
    if (!user && b.pw && false){
      const r = await createCust({ phone: o.phone, name: o.name, pass: b.pw, dob: b.dob, ref: b.ref, area: o.area, addr: o.addr, country: o.country });
      if (r.error) return { error: r.error };
      user = r.user; token = await newSession(user);
    }
    o.ptsUsed = 0; o.ptsOff = 0;
    const loy = loyOf(set);
    if (user && loy.on && Number(b.usePts) > 0){
      const unit = syp(loy.blockUsd, rate), room = Math.max(0, base - o.shamOff);
      let blocks = Math.min(Math.floor(Number(b.usePts) / loy.blockPts), Math.floor(balance(user) / loy.blockPts), unit ? Math.floor(room / unit) : 0);
      if (blocks > 0){ o.ptsUsed = blocks * loy.blockPts; o.ptsOff = blocks * unit; spend(user, o.ptsUsed); }
    }
    o.total = Math.max(0, base - o.shamOff - o.ptsOff) + o.ship;
    o.dep = o.pay === 'sham' ? o.total : 0;
    /* حد «الطلب الكبير» على قيمة المنتجات، لا على أجرة الشحن */
    /* الجملة: كل طلب يؤكده التاجر مرتين (في التطبيق ثم على واتساب) قبل أن تخرج البضاعة */
    o.conf = true;
    o.status = o.dep || o.conf ? 'dep' : 'new'; o.ts = { [o.status]: o.placed };
    if (user){
      o.uid = user.phone;
      if (b.saveAddr !== false && o.addr && !(user.addrs || []).some(a => a.area === o.area && a.addr === o.addr)){
        user.addrs = (user.addrs || []).concat([{ id: 'a' + Date.now().toString(36).slice(-4), label: (user.addrs || []).length ? 'عنوان ' + ((user.addrs || []).length + 1) : 'البيت', area: o.area, addr: o.addr }]).slice(-8);
      }
      if (!user.defAddr && (user.addrs || []).length) user.defAddr = user.addrs[0].id;
      user.pay = o.pay;
      await putDoc('users', user.phone, clean(user));
    }
    return { token, user: user ? custPublic(user) : null };
  }

  /* ---------- sweep: points after the return window, refunds, sold counters ---------- */
  let sweeping = false;
  async function sweep(){
    if (sweeping) return; sweeping = true;
    try {
      const set = await kv('set'), loy = loyOf(set), rate = Number(set.rate) || 115, now = Date.now();
      const orders = (await listDocs('orders')).map(r => ({ id: r.id, dev: r.dev, o: r.data }));
      const rets = (await listDocs('returns')).map(r => r.data);
      const users = {};
      const getU = async ph => { if (!(ph in users)){ const u = await getDoc('users', ph); users[ph] = u && !u._deleted ? clean(u) : null; } return users[ph]; };
      const touched = new Set();
      for (const x of orders){
        const o = x.o;
        /* طلب إرجاع لم يُبتّ فيه بعد: ننتظر القرار (حتى 30 يومًا) بدل أن تضيع نقاط الطلب */
        const myRets = rets.filter(r => r.order === o.no && r.type === 'rf');
        const waiting = myRets.some(r => !r.st || r.st === 'new') && (o.delivered || 0) + 30 * 86400000 > now;
        if (o.status === 'done' && !o.ptsDone && !waiting && (o.delivered || 0) + RET_DAYS * 86400000 < now){
          o.ptsDone = true;
          /* النقاط على ما بقي عند الزبون بعد خصم ما أُعيد فعلًا (الإرجاع المرفوض لا يُحسب) */
          const back = myRets.filter(r => r.st !== 'rej').reduce((s, r) => s + (Number(r.refund) || 0), 0);
          const kept = (o.sub - o.off) - back;
          const u = o.uid ? await getU(o.uid) : null;
          if (u && loy.on && kept > syp(loy.minUsd, rate)){
            addPts(u, loy.orderPts, 'order', o.no, set); touched.add(u.phone);
            /* نقاط الدعوة بنفس شرط نقاط الشراء: أول طلب مكتمل للصديق فوق الحد الأدنى */
            if (u.refBy && !u.refPaid){
              const ref = await getU(u.refBy);
              if (ref){ addPts(ref, loy.refPts, 'ref', u.name, set); touched.add(ref.phone); }
              u.refPaid = true;
            }
          }
          await putDoc('orders', x.id, o, x.dev);
        }
        if (o.status === 'cancel' && o.ptsUsed && !o.ptsBack && o.uid){
          const u = await getU(o.uid);
          if (u){ addPts(u, o.ptsUsed, 'back', o.no, set); touched.add(u.phone); }
          o.ptsBack = true; await putDoc('orders', x.id, o, x.dev);
        }
      }
      for (const ph of touched) if (users[ph]) await putDoc('users', ph, users[ph]);
      for (const ph of touched) if (users[ph]) await note('', ph, 'تحدّث رصيد نقاطك: ' + balance(users[ph]) + ' نقطة', 'pts', '');
      /* تذكير قبل انتهاء النقاط بأسبوع (مرة لكل دفعة) */
      const allU = (await listDocs('users')).filter(r => r.data.role === 'cust' && (r.data.pts || []).length);
      for (const r of allU){
        const u = r.data; let hit = 0;
        (u.pts || []).forEach(e => { if (e.left > 0 && !e.warned && e.exp > now && e.exp < now + 7 * 86400000){ e.warned = true; hit += e.left; } });
        if (hit){ await putDoc('users', r.id, u); await note('', r.id, hit + ' نقطة من رصيدك تنتهي خلال أسبوع، استخدمها في طلبك القادم', 'pts', ''); }
      }
      /* «أعلمني عند توفره» و«نبّهني إذا نزل السعر» */
      const stock = await kv('stock'), prodRows = await listDocs('products'), pm = Object.fromEntries(prodRows.map(r => [r.id, r.data]));
      for (const r of await listDocs('alerts')){
        const a = r.data, p = pm[a.pid];
        if (!p){ await q("delete from docs where coll='alerts' and id=$1", [r.id]); continue; }
        const priceNow = p.ps ? p.ps : L.syp(p.p, rate);
        const ok = a.kind === 'stock' ? !L.out(stock, Object.assign({ id: a.pid }, p), '') : priceNow < a.ps;
        if (!ok) continue;
        await note(r.dev || '', a.uid || '', a.kind === 'stock' ? 'عاد «' + p.n + '» للتوفر، اطلبه قبل أن ينفد' : 'نزل سعر «' + p.n + '»', a.kind, a.pid);
        await q("delete from docs where coll='alerts' and id=$1", [r.id]);
      }
      /* تنظيف: الإشعارات بعد 60 يومًا، وسجل التعديلات بعد سنة */
      await q("delete from docs where coll='notes' and updated < $1", [now - 60 * 86400000]);
      await q("delete from docs where coll='audit' and updated < $1", [now - 365 * 86400000]);
      const sold = {};
      orders.forEach(({ o }) => {
        if (o.status === 'cancel' || o.placed < now - 30 * 86400000) return;
        o.items.forEach(it => { const s = sold[it.id] = sold[it.id] || [0, 0]; s[1] += it.q; if (o.placed > now - 3 * 86400000) s[0] += it.q; });
      });
      const cur = await kv('sold');
      if (JSON.stringify(cur) !== JSON.stringify(sold)) await putDoc('kv', 'sold', sold);
      if (now - lastGc > 86400000){ lastGc = now; try { const n = await gcImages(); if (n) console.log('gc images', n); } catch (e) { console.error('gc', e.message); } }
    } catch (e) { console.error('sweep', e); }
    sweeping = false;
  }
  setInterval(() => serial(sweep), 20 * 60000).unref();
  setTimeout(() => serial(sweep), 15000).unref();

  app.post('/api/sweep', wrap(async (req, res) => {
    const me = await auth(req); if (!me || me.role !== 'owner') return bad(res, 'لصاحب المتجر فقط', 403);
    await serial(sweep); res.json({ ok: true });
  }));

  /* ---------- birth-day draw ---------- */
  app.post('/api/draw', wrap(async (req, res) => {
    const me = await auth(req); if (!me || !['owner', 'staff'].includes(me.role)) return bad(res, 'غير مسموح', 403);
    const d = new Date(), ym = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'), mm = ym.slice(5);
    const done = new Set((await listDocs('orders')).filter(r => r.data.status === 'done' && r.data.uid).map(r => r.data.uid));
    const pool = (await listDocs('users')).filter(r => r.data.role === 'cust' && r.data.dob && r.data.dob.slice(5, 7) === mm && done.has(r.id));
    const draws = await kv('draws');
    if (req.body && req.body.preview) return res.json({ n: pool.length, ym, winner: draws[ym] || null });
    if (draws[ym] && !(req.body && req.body.again)) return bad(res, 'أُجري سحب هذا الشهر، الفائز: ' + draws[ym].name);
    if (!pool.length) return bad(res, 'لا يوجد مشاركون هذا الشهر (زبائن وُلدوا هذا الشهر ولهم طلب مكتمل)');
    const w = pool[crypto.randomInt(0, pool.length)];
    draws[ym] = { phone: w.id, name: w.data.name, at: Date.now(), n: pool.length };
    await putDoc('kv', 'draws', draws);
    await audit(me, 'أجرى سحب يوم الميلاد', ym, 'الفائز ' + w.data.name + ' من ' + pool.length);
    await notify('سحب يوم الميلاد لشهر ' + ym + ': الفائز ' + w.data.name + ' · ' + w.id + ' (من ' + pool.length + ' مشاركين)');
    res.json({ winner: draws[ym], n: pool.length, ym });
  }));

  /* ---------- reviews & questions ---------- */
  app.post('/api/review', wrap(async (req, res) => {
    const me = await auth(req); if (!me || me.role !== 'cust') return bad(res, 'سجّل الدخول لتكتب تقييمًا', 401);
    const b = req.body || {}, pid = String(b.pid || '').slice(0, 40);
    const mine = await q("select data from docs where coll='orders' and not deleted and data->>'uid'=$1", [me.phone]);
    const bought = mine.rows.some(r => r.data.status === 'done' && r.data.items.some(it => it.id === pid));
    if (!bought) return bad(res, 'التقييم متاح بعد استلام هذا المنتج');
    /* معرّف عشوائي: رقم الزبون لا يدخل في معرّف التقييم. تقييم واحد لكل زبون ومنتج (يُستبدل القديم) */
    const old = await q("select id from docs where coll='reviews' and data->>'uid'=$1 and data->>'pid'=$2 limit 1", [me.phone, pid]);
    const id = old.rows[0] ? old.rows[0].id : 'rv' + crypto.randomBytes(9).toString('hex');
    const d = { pid, name: (me.nick || me.name || '').split(' ')[0].slice(0, 20), stars: Math.max(1, Math.min(5, parseInt(b.stars, 10) || 5)), text: String(b.text || '').trim().slice(0, 600),
      sz: String(b.sz || '').slice(0, 10), h: Math.max(0, Math.min(230, parseInt(b.h, 10) || 0)), wt: Math.max(0, Math.min(250, parseInt(b.wt, 10) || 0)), fit: ['small', 'ok', 'big'].includes(b.fit) ? b.fit : '', at: Date.now(), ok: false, uid: me.phone };
    await putDoc('reviews', id, d);
    await notify('تقييم جديد ' + d.stars + '★ بانتظار موافقتك · ' + (d.text || '').slice(0, 100));
    res.json({ ok: true });
  }));
  app.post('/api/qa', wrap(async (req, res) => {
    const me = await auth(req);
    if (!req.dev && !me) return bad(res, 'جهاز غير معروف');
    if (throttled('qa:' + (req.dev || me.phone)) || ipFlood(req, 'qa', 30)) return bad(res, 'أسئلة كثيرة، انتظر قليلًا', 429);
    const b = req.body || {}, text = String(b.q || '').trim().slice(0, 400);
    if (text.length < 4) return bad(res, 'اكتب سؤالك');
    const no = 'Q-' + await nextNum('qa', 1);
    await putDoc('qa', no, { no, pid: String(b.pid || '').replace(/[^\w-]/g, '').slice(0, 40), q: text, a: '', at: Date.now(), name: me ? (me.nick || me.name || '').split(' ')[0] : '' }, req.dev || null);
    await notify('سؤال جديد عن منتج: ' + text.slice(0, 140));
    res.json({ ok: true });
  }));

  /* ---------- supplier proposals ---------- */
  app.post('/api/supedit', wrap(async (req, res) => {
    const me = await auth(req); if (!me || me.role !== 'supplier') return bad(res, 'للموردين فقط', 403);
    const perm = await kv('supperm'); if (perm[me.sup] !== 'edit') return bad(res, 'حسابك للمراقبة فقط، اطلب صلاحية التعديل من إيبلا شوب', 403);
    if (throttled('supedit:' + me.phone)) return bad(res, 'اقتراحات كثيرة، انتظر قليلًا', 429);
    const b = req.body || {}, data = {};
    if (typeof b.n === 'string' && b.n.trim().length >= 2) data.n = b.n.trim().slice(0, 120);
    if (Number(b.p) > 0) data.p = Math.round(Number(b.p) * 100) / 100;
    if (typeof b.d === 'string') data.d = b.d.trim().slice(0, 1500);
    if (typeof b.sizes === 'string') data.sizes = b.sizes.split(/[,،]/).map(s => s.trim()).filter(Boolean).slice(0, 12);
    if (typeof b.cat === 'string' && /^[a-z]{2,20}$/.test(b.cat)) data.cat = b.cat;
    const pid = String(b.pid || '').slice(0, 40);
    if (pid){ const p = await getDoc('products', pid); if (!p || p._deleted || p.sup !== me.sup) return bad(res, 'المنتج ليس من منتجاتك'); }
    else if (!data.n || !data.p || !b.img) return bad(res, 'للمنتج الجديد: الاسم والسعر والصورة');
    if (!Object.keys(data).length) return bad(res, 'لا يوجد تعديل');
    const no = 'SE-' + await nextNum('supedit', 1);
    const doc = await liftImages({ no, sup: me.sup, by: me.name, pid, data, img: typeof b.img === 'string' ? b.img : '', at: Date.now(), st: 'new' });
    doc.img = safeImg(doc.img);
    if (!pid && !doc.img) return bad(res, 'صورة المنتج غير صالحة، ارفعها من جديد');
    await putDoc('supedits', no, doc);
    await notify('اقتراح من المورد ' + me.name + ' بانتظار موافقتك: ' + (pid ? 'تعديل منتج' : 'منتج جديد «' + data.n + '»'));
    res.json({ doc });
  }));
  app.post('/api/supedit/:no/:act', wrap(async (req, res) => {
    const me = await auth(req); if (!me || !['owner', 'staff'].includes(me.role)) return bad(res, 'غير مسموح', 403);
    const d = await getDoc('supedits', req.params.no); if (!d || d.st !== 'new') return bad(res, 'الاقتراح غير موجود أو تمت معالجته');
    const s = clean(d);
    if (req.params.act === 'ok'){
      if (s.pid){
        const p = clean(await getDoc('products', s.pid));
        if (!p) return bad(res, 'المنتج غير موجود');
        Object.assign(p, s.data); if (s.data.p) p.ps = 0;
        await putDoc('products', s.pid, p);
      } else {
        /* القسم يختاره من يوافق. بلا قسم صحيح لا يظهر المنتج في أي مكان، فنرفض الموافقة */
        const cat = /^[a-z]{2,20}$/.test(String((req.body || {}).cat || '')) ? String(req.body.cat) : (s.data.cat || '');
        if (!cat) return bad(res, 'اختر القسم الذي يُنشر فيه المنتج');
        const id = 'u' + Date.now().toString(36);
        const n = (await listDocs('products')).filter(r => r.data.sup === s.sup).length + 1;
        await putDoc('products', id, Object.assign({ id, sup: s.sup, sku: s.sup + '-' + String(n).padStart(4, '0'), pub: 'EB' + await nextNum('pub', 2001), imgs: [s.img], nw: true, r: 5, rc: 0, custom: true, ret: 'sealed',
          ne: '', o: 0, ps: 0, os: 0, d: '', de: '', war: '', aud: '', ft: false, specs: [], kw: '', sizes: null, fit: null, brand: '', showBrand: false, w: 0, big: false, frag: false, orig: '', video: '' }, s.data, { cat }));
      }
      s.st = 'ok';
    } else s.st = 'rej';
    s.done = Date.now(); s.doneBy = me.name;
    await putDoc('supedits', s.no, s);
    await audit(me, s.st === 'ok' ? 'وافق على اقتراح مورد' : 'رفض اقتراح مورد', s.no, (s.data && s.data.n) || s.pid || '');
    res.json({ doc: s });
  }));

  /* ---------- alerts: back in stock / price drop ---------- */
  app.post('/api/alert', wrap(async (req, res) => {
    const me = await auth(req), b = req.body || {};
    if (!req.dev && !me) return bad(res, 'جهاز غير معروف');
    if (ipFlood(req, 'alert', 60)) return bad(res, 'محاولات كثيرة، انتظر قليلًا', 429);
    const pid = String(b.pid || '').replace(/[^\w-]/g, '').slice(0, 40), kind = b.kind === 'price' ? 'price' : 'stock';
    const p = await getDoc('products', pid); if (!p || p._deleted) return bad(res, 'المنتج غير موجود');
    const uid = me && me.role === 'cust' ? me.phone : '';
    const id = pid + '|' + kind + '|' + (uid || req.dev);
    if (b.off){ await q("delete from docs where coll='alerts' and id=$1", [id]); return res.json({ ok: true, on: false }); }
    const set = await kv('set'), rate = Number(set.rate) || 115;
    await putDoc('alerts', id, { pid, kind, uid, at: Date.now(), ps: p.ps ? p.ps : L.syp(p.p, rate) }, uid ? null : req.dev);
    res.json({ ok: true, on: true });
  }));

  /* ---------- points: manual add / deduct by the owner ---------- */
  app.post('/api/custs/points', wrap((req, res) => serial(async () => {
    const me = await auth(req); if (!me || me.role !== 'owner') return bad(res, 'لصاحب المتجر فقط', 403);
    const b = req.body || {}, n = Math.round(Number(b.n) || 0), why = String(b.why || '').trim().slice(0, 80);
    if (!n || Math.abs(n) > 5000) return bad(res, 'اكتب عدد النقاط (موجب للإضافة، سالب للخصم)');
    if (why.length < 3) return bad(res, 'اكتب السبب');
    const u0 = await getDoc('users', L.normPhone(b.phone)); if (!u0 || u0._deleted || u0.role !== 'cust') return bad(res, 'الزبون غير موجود');
    const u = clean(u0), set = await kv('set');
    if (n > 0) addPts(u, n, 'adm', why, set);
    else { const take = Math.min(-n, balance(u)); if (!take) return bad(res, 'رصيد الزبون صفر'); spend(u, take); u.log[u.log.length - 1].why = 'adm'; u.log[u.log.length - 1].ref = why; }
    await putDoc('users', u.phone, u);
    await audit(me, n > 0 ? 'أضاف نقاطًا لزبون' : 'خصم نقاطًا من زبون', u.phone, Math.abs(n) + ' نقطة · ' + why);
    await note('', u.phone, (n > 0 ? 'أُضيفت ' + n + ' نقطة إلى رصيدك' : 'خُصمت ' + Math.abs(n) + ' نقطة من رصيدك') + ' · ' + why, 'pts', '');
    res.json({ ok: true, pts: balance(u) });
  })));

  /* ---------- returns: who pays the return shipping ---------- */
  C.retPayer = reason => FAULT[reason] || 'cust';
  /* فحص طلب الإرجاع على الخادم: الطلب مستلَم وضمن المهلة، القطعة منه، الكمية لا تزيد عمّا بقي، والمبلغ يحسبه الخادم */
  C.checkReturn = function (d, o, allRets, prod, team){
    if (o.status !== 'done') return { error: 'الإرجاع متاح بعد استلام الطلب' };
    if (!team && (o.delivered || 0) + (RET_DAYS + 1) * 86400000 < Date.now()) return { error: 'انتهت مهلة الإرجاع (' + RET_DAYS + ' أيام من الاستلام)' };
    const lines = (o.items || []).filter(it => it.id === d.item);
    if (!lines.length) return { error: 'هذه القطعة ليست في الطلب' };
    const fault = !!FAULT[d.reason];
    if (prod && prod.ret === 'no' && !fault && !team) return { error: 'هذه القطعة لا تُرجَع إلا إذا كان فيها عيب أو وصلت بالخطأ' };
    /* قرار 17 كانون الأول 2026: إرجاع المبلغ للقطعة المعيبة أو التي وصلت بالخطأ فقط. السليمة تُستبدل وأجرة الشحن على الزبون */
    if (!fault && !team) return { error: 'في الجملة لا تبديل ولا إرجاع إلا إذا وصلت البضاعة معيبة أو مخالفة للمواصفات المتفق عليها' };
    if (d.type === 'rf' && !fault && !team) return { error: 'إرجاع المبلغ للقطعة المعيبة أو التي وصلت بالخطأ فقط. يمكنك استبدالها خلال ' + RET_DAYS + ' أيام' };
    const bought = lines.reduce((s, it) => s + it.q, 0);
    const asked = allRets.filter(r => r.order === o.no && r.item === d.item && r.st !== 'rej').reduce((s, r) => s + (Number(r.qty) || 1), 0);
    const left = bought - asked;
    if (left < 1) return { error: 'يوجد طلب إرجاع لهذه القطعة من قبل' };
    const want = Math.max(1, parseInt(d.qty, 10) || 1);
    if (want > left) return { error: 'الكمية المتاحة للإرجاع من هذه القطعة: ' + left };
    const qty = want;
    const line = lines[0].ps * qty;
    const cut = (o.off || 0) + (o.shamOff || 0) + (o.ptsOff || 0);
    const share = cut && o.sub ? Math.round(cut * line / o.sub / 10) * 10 : 0;
    return { qty, share, refund: d.type === 'rf' ? Math.max(0, line - share) : 0 };
  };
  /* ---------- صور بلا صاحب: تُحذف بعد أسبوع (صورة استُبدلت أو لم يُحفظ ما رُفعت له) ---------- */
  let lastGc = 0;
  async function gcImages(){
    const used = new Set(['shamqr']);
    const r = await q("select data::text as t from docs where data::text like '%/img/%'");
    r.rows.forEach(x => { const re = /\/img\/([\w-]{4,40})/g; let m; while ((m = re.exec(x.t))) used.add(m[1]); });
    const old = await q('select id from images where created < $1', [Date.now() - 7 * 86400000]);
    const dead = old.rows.map(x => x.id).filter(id => !used.has(id));
    for (let i = 0; i < dead.length; i += 200) await q('delete from images where id = any($1)', [dead.slice(i, i + 200)]);
    return dead.length;
  }
  C.gcImages = gcImages;

  const retPayer = C.retPayer;
  /* إعادة إرسال الطلب نفسه (البند 34): الزبون الجديد الذي ضاع عنه الرد يستلم جلسة لحسابه الذي أُنشئ مع الطلب الأول */
  async function replayAuth(uid){ const u = await getDoc('users', uid); if (!u || u._deleted || u.role !== 'cust') return {}; return { token: await newSession(u), user: custPublic(u) }; }
  return { trOf, replayAuth, finalizeOrder, sweep, custPublic, balance, retPayer, checkReturn: C.checkReturn, gcImages };
};
