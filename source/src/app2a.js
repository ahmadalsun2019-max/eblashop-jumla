/* ===== إيبلا شوب v2 · mobile app prototype (customer + admin + supplier) ===== */
const $ = function(s, r){ return (r || document).querySelector(s); };
const $$ = function(s, r){ return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
const view = $('#view'), bottom = $('#bottom'), layer = $('#layer'), toastEl = $('#toast'), screenEl = $('#screen');
const SITE = 'https://jumla.eblashop.com';
const K = SERVER ? 'sqs_' : EMPTY ? 'sqe_' : 'sq2_';
const F = {prod:['منتج واحد', 'منتجان', 'منتجات', 'منتجًا'], piece:['قطعة واحدة', 'قطعتان', 'قطع', 'قطعة'], order:['طلب واحد', 'طلبان', 'طلبات', 'طلبًا'],
  res:['نتيجة واحدة', 'نتيجتان', 'نتائج', 'نتيجة'], msg:['رسالة واحدة', 'رسالتان', 'رسائل', 'رسالة'], cat:['قسم واحد', 'قسمان', 'أقسام', 'قسمًا'],
  min:['دقيقة', 'دقيقتين', 'دقائق', 'دقيقة'], hour:['ساعة', 'ساعتين', 'ساعات', 'ساعة'], day:['يوم', 'يومين', 'أيام', 'يومًا']};
function nq(n, f){ if (n === 1) return f[0]; if (n === 2) return f[1]; return n + ' ' + (n >= 3 && n <= 10 ? f[2] : n === 0 ? f[2] : f[3]); }

/* extra icons */
IC.wa = '<path d="M4 20l1.3-4.1A8 8 0 1 1 8.3 19z"/><path d="M9.2 8.6c-.4 2.9 2.6 6 5.6 5.7l.9-1.3-1.8-.9-.8.7a3.6 3.6 0 0 1-2-2l.7-.8-.9-1.8z"/>';
IC.qr = '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3zM20 14v.01M14 20v.01M17 17h3v3h-3"/>';
IC.fb = '<path d="M15 3h-2.5A3.5 3.5 0 0 0 9 6.5V10H6.5v3.5H9V21h3.5v-7.5H15l.5-3.5h-3V7a1 1 0 0 1 1-1H15z"/>';
IC.link = '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>';
IC.lock = '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>';
IC.print = '<path d="M7 9V3h10v6"/><rect x="3" y="9" width="18" height="8" rx="2"/><path d="M7 14h10v7H7z"/>';
IC.key = '<circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M17 6l3 3M15 8l2 2"/>';
IC.list = '<path d="M9 6h11M9 12h11M9 18h11"/><path d="M4.5 6h.01M4.5 12h.01M4.5 18h.01"/>';
IC.gear = '<circle cx="12" cy="12" r="3"/><path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M5.5 18.5l1.7-1.7M16.8 7.2l1.7-1.7"/>';

/* ---------- state ---------- */
const S = {
  cart: load(K + 'cart', []), favs: load(K + 'favs', []), coupon: load(K + 'coupon', ''), stock: load(K + 'stock', {}),
  notify: load(K + 'notify', {}), prof: load(K + 'prof', {}), chat: load(K + 'chat', []), returns: load(K + 'returns', []),
  ready: load(K + 'ready', {}), cardN: load(K + 'cardn', false), orders: load(K + 'orders', null), custom: load(K + 'custom', []),
  ovr: load(K + 'ovr', {}), reqs: load(K + 'reqs', null), fb: load(K + 'fb', null), tg: load(K + 'tg', null), set: load(K + 'set', null),
  seedAt: load(K + 'seedat', 0), lastNo: load(K + 'lastno', ''), votes: load(K + 'votes', {}), miss: load(K + 'miss', null), sups: load(K + 'sups', null), contracts: load(K + 'contracts', []), ctDraft: null, auth: load(K + 'auth', false), audCat: '', ps: null,
  sel: {}, list: {key:'', f:'all', sort:'best'}, q: '', ret: {}, co: null, qs: null, stockQ: '', apQ: '', aoF: 'act', dlvTab: 'way', rq: {}, ap: null, inbox: 'req', qsz: '', rate: {}, aiBusy: false
};
const ORIG = {};
PRODUCTS.forEach(function(p){ ORIG[p.id] = {n:p.n, p:p.p, o:p.o, ps:p.ps, os:p.os, d:p.d, kw:p.kw, specs:p.specs, ret:p.ret, sizes:p.sizes, fit:p.fit}; });
const HIDDEN = [];
function allProds(){ return PRODUCTS.concat(HIDDEN); }
function regProduct(p){
  const i = PMAP[p.id] ? PRODUCTS.indexOf(PMAP[p.id]) : -1, h = PMAP[p.id] ? HIDDEN.indexOf(PMAP[p.id]) : -1;
  if (h > -1) HIDDEN.splice(h, 1);
  if (p.hid || p.gone){ if (i > -1) PRODUCTS.splice(i, 1); HIDDEN.push(p); }
  else if (i > -1) PRODUCTS[i] = p; else PRODUCTS.push(p);
  PMAP[p.id] = p;
}
const AI_KEYS = {gemini:1, claude:1, open:1};
const PERMS = [['orders', 'الطلبات'], ['delivery', 'الشحنات والتحصيل'], ['products', 'المنتجات والصور'], ['prices', 'الأسعار وسعر الصرف'], ['inbox', 'الرسائل والتقييمات'], ['settings', 'الإعدادات']];
function defaultSet(){
  return {aiImg:'gemini', aiTxt:'claude', waO:'', waS:'', staff:[
    {n:'صاحب إيبلا شوب (أنت)', owner:true},
    {n:'موظف التصوير والمنتجات', p:['products', 'inbox']},
    {n:'موظف الفحص والتغليف والشحن', p:['orders', 'delivery']}
  ]};
}
function fixOrder(o){
  if (o.total === undefined){ const t = orderTotals(o.items, o.coupon || ''); o.sub = t.sub; o.off = t.off; o.total = t.total; if (o.dep === undefined) o.dep = o.pay === 'sham' ? t.total : t.dep; }
  if (o.pay === 'sham' && o.dep && o.depFull === undefined) o.depFull = true;
  if (o.dep && o.depOk === undefined) o.depOk = o.status !== 'dep' && o.status !== 'cancel';
  if (!o.ts){ const H = 3600000; o.ts = {new:o.placed}; if (['prep', 'way', 'done'].indexOf(o.status) > -1) o.ts.prep = o.placed + 3 * H; if (['way', 'done'].indexOf(o.status) > -1) o.ts.way = o.placed + 20 * H; if (o.status === 'done') o.ts.done = o.delivered; if (o.dep) o.ts.dep = o.placed + H; }
  o.items.forEach(function(it){ if (it.ps === undefined && PMAP[it.id]) it.ps = pS(PMAP[it.id]); });
  if (!o.rate) o.rate = RATE;
  if (o.status === 'done' && o.payRec && !o.payRec.by) o.payRec.by = 'ship';
  if (o.area) o.area = areaId(o.area);
  return o;
}
function seedAll(){
  const now = Date.now(), H = 3600000, D = 86400000;
  if (EMPTY){ S.orders = []; S.miss = {}; S.reqs = []; S.fb = []; S.tg = []; S.seedAt = now; return; }
  S.orders = seedOrders().map(function(o){ o.seed = true; return fixOrder(o); });
  S.orders.forEach(function(o){ if (o.no === 'SQ-1031') o.txn = '4821'; });
  [{no:'SQ-1012', area:'idlib', name:'سارة', phone:'0955 118 220', addr:'إدلب، حي الثورة، بناء الأمل', items:[{id:'kettle', ci:0, sz:'', q:1}], pay:'cod', placed:now - 20 * D, status:'done', delivered:now - 18 * D, code:'5512', payRec:{m:'cash', cur:'ل.س', amt:'', handed:now - 17 * D}},
   {no:'SQ-1018', area:'idlib', name:'سارة', phone:'0955 118 220', addr:'إدلب، حي الثورة، بناء الأمل', items:[{id:'tee', ci:1, sz:'M', q:2}], pay:'cod', placed:now - 9 * D, status:'done', delivered:now - 7 * D, code:'6630', payRec:{m:'sham', cur:'', amt:'', handed:now - 6 * D}},
   {no:'SQ-1015', area:'tal', name:'محمود', phone:'0936 440 551', addr:'', items:[{id:'jeans', ci:0, sz:'34', q:1}], pay:'cod', placed:now - 12 * D, status:'cancel', cancelBy:'refused', fails:[{r:'رفض الاستلام', at:now - 10 * D}], code:'2290'}
  ].forEach(function(o){ o.seed = true; o.hist = true; S.orders.push(fixOrder(o)); });
  S.miss = {'مدفأة غاز': 3, 'شاحن آيفون': 2, 'حفاضات أطفال': 2};
  S.reqs = [{no:'RQ-301', name:'أبو محمد', phone:'0944 555 120', text:'أريد ثريا مثل هذه لكن بلون ذهبي، رأيتها على فيسبوك', img:'img/lamp.jpg', at:now - 3 * H, seed:true}];
  S.fb = [
    {type:'rate', order:'SQ-1019', stars:5, text:'التغليف مرتب ووصل الطلب في موعده، والمقلاة مطابقة للصورة تمامًا', at:now - 2 * D},
    {type:'gen', text:'أتمنى أن تضيفوا قسم ألعاب الأطفال قبل العيد', at:now - D}
  ];
  S.tg = [];
  S.orders.filter(function(o){ return !o.sample; }).sort(function(a, b){ return a.placed - b.placed; }).forEach(function(o){ S.tg.unshift({t:tgOrderText(o), at:o.placed}); });
  S.tg.unshift({t:'طلب خاص RQ-301 من «اطلبه منا» · مع صورة', at:now - 3 * H});
  S.tg.sort(function(a, b){ return b.at - a.at; });
  S.seedAt = now;
}
function tgOrderText(o){
  const a = areaById(o.area), n = o.items.reduce(function(s, it){ return s + it.q; }, 0);
  return 'طلب جديد ' + o.no + ' · ' + (a ? a.n : '') + ' · ' + nq(n, F.piece) + ' · ' + moneyT(o.total) + ' · ' + (o.pay === 'sham' ? 'شام كاش' : 'الدفع عند الاستلام') + (o.conf && !o.depOk ? ' · بانتظار تأكيد الزبون على واتساب' : '');
}
function tg(t){ if (SERVER) return; if (!Array.isArray(S.tg)) S.tg = []; S.tg.unshift({t:t, at:Date.now()}); S.tg = S.tg.slice(0, 40); }
function sane(){
  if (!Array.isArray(S.custom)) S.custom = [];
  S.custom = S.custom.filter(function(p){ return p && p.id && p.n && Array.isArray(p.imgs) && p.imgs[0] && catById(p.cat); });
  S.custom.forEach(function(p){ if (!Array.isArray(p.specs)) p.specs = []; regProduct(p); });
  if (!S.ovr || typeof S.ovr !== 'object') S.ovr = {};
  Object.keys(S.ovr).forEach(function(id){ if (PMAP[id] && !PMAP[id].custom) Object.assign(PMAP[id], S.ovr[id]); else delete S.ovr[id]; });
  if (EMPTY){ if (!Array.isArray(S.orders)) S.orders = []; S.orders = S.orders.filter(function(o){ return o && o.no && Array.isArray(o.items) && o.items.length && o.items.every(function(it){ return PMAP[it.id]; }); }); }
  else if (!Array.isArray(S.orders) || !S.orders.length || !S.orders.every(function(o){ return o && o.no && Array.isArray(o.items) && o.items.every(function(it){ return PMAP[it.id]; }); })) seedAll();
  S.orders.forEach(fixOrder);
  const now = Date.now(), shift = S.seedAt ? now - S.seedAt : 0;
  if (shift > 60000){
    S.orders.forEach(function(o){ if (!o.seed) return; o.placed += shift; if (o.delivered) o.delivered += shift; Object.keys(o.ts || {}).forEach(function(k){ if (o.ts[k]) o.ts[k] += shift; }); });
    S.seedAt = now;
  }
  if (!Array.isArray(S.reqs)) S.reqs = [];
  if (!Array.isArray(S.fb)) S.fb = [];
  if (!Array.isArray(S.tg)) S.tg = [];
  if (!S.set || typeof S.set !== 'object' || !Array.isArray(S.set.staff)) S.set = defaultSet();
  if (!AI_KEYS[S.set.aiImg]) S.set.aiImg = 'gemini';
  if (!AI_KEYS[S.set.aiTxt]) S.set.aiTxt = 'claude';
  delete S.set.ai;
  if (!Array.isArray(S.cart)) S.cart = [];
  S.cart = S.cart.filter(function(it){ return it && PMAP[it.id] && it.q > 0; });
  S.cart.forEach(function(it){ const p = PMAP[it.id]; if (!p.colors || !p.colors[it.ci]) it.ci = 0; if (typeof it.sz !== 'string') it.sz = ''; });
  if (!Array.isArray(S.favs)) S.favs = [];
  S.favs = S.favs.filter(function(id){ return PMAP[id]; });
  if (!Array.isArray(S.chat)) S.chat = [];
  if (!Array.isArray(S.returns)) S.returns = [];
  if (!S.miss || typeof S.miss !== 'object') S.miss = {};
  if (S.sups && typeof S.sups === 'object' && Object.keys(S.sups).length){ Object.keys(SUPS).forEach(function(k){ delete SUPS[k]; }); Object.keys(S.sups).forEach(function(k){ SUPS[k] = String(S.sups[k] || k); }); }
  if (!SUPS[MY_SUP]) MY_SUP = Object.keys(SUPS)[0];
  ['stock', 'notify', 'ready', 'prof', 'votes'].forEach(function(k){ if (!S[k] || typeof S[k] !== 'object') S[k] = {}; });
  if (S.coupon && !COUPONS[S.coupon]) S.coupon = '';
  if (typeof RATE !== 'number' || !(RATE > 0)) setRate(115);
}
sane();
function persist(){
  save(K + 'cart', S.cart); save(K + 'favs', S.favs); save(K + 'coupon', S.coupon); save(K + 'stock', S.stock);
  save(K + 'notify', S.notify); save(K + 'prof', S.prof); save(K + 'chat', S.chat.slice(-40)); save(K + 'returns', S.returns);
  save(K + 'ready', S.ready); save(K + 'cardn', S.cardN); save(K + 'orders', S.orders); save(K + 'custom', S.custom);
  save(K + 'ovr', S.ovr); save(K + 'reqs', S.reqs); save(K + 'fb', S.fb.slice(0, 60)); save(K + 'tg', S.tg); save(K + 'set', S.set);
  save(K + 'seedat', S.seedAt); save(K + 'lastno', S.lastNo); save(K + 'votes', S.votes); save(K + 'miss', S.miss); save(K + 'sups', S.sups || null); save(K + 'contracts', S.contracts || []); save(K + 'auth', !!S.auth);
  if (SERVER) scheduleSync();
}
persist();

/* ---------- helpers ---------- */
function cartCount(){ return S.cart.reduce(function(n, it){ return n + it.q; }, 0); }
function cartItems(){ return S.cart.map(function(it){ return {id:it.id, ci:it.ci, sz:it.sz, q:it.q, ps:pS(PMAP[it.id])}; }); }
function totals0(){ return orderTotals(cartItems(), S.coupon); }
function varText(p, ci, sz){ const a = []; if (p.colors && p.colors[ci || 0]) a.push('اللون: ' + p.colors[ci || 0][0]); if (sz) a.push('المقاس: ' + sz); return a.join(' · '); }
function oosSz(id, sz){ return !!sz && S.stock[id + '|' + sz] === false; }
function oos(id){ const p = PMAP[id]; return S.stock[id] === false || !!(p && p.sizes && p.sizes.length && p.sizes.every(function(z){ return oosSz(id, z); })); }
function itemOut(it){ return oos(it.id) || oosSz(it.id, it.sz); }
function addToCart(id, ci, sz, q){
  if (oos(id) || oosSz(id, sz)){ toast(sz && oosSz(id, sz) ? 'نفد هذا المقاس حاليًا' : 'نفد هذا المنتج حاليًا'); return false; }
  const ex = S.cart.find(function(it){ return it.id === id && it.ci === ci && it.sz === sz; });
  if (ex) ex.q = Math.min(20, ex.q + q); else S.cart.push({id:id, ci:ci, sz:sz, q:q});
  persist(); updateBadges(); return true;
}
function myOrders(){ return S.orders.filter(function(o){ return o.mine; }).sort(function(a, b){ return b.placed - a.placed; }); }
function findOrder(no){ return S.orders.find(function(o){ return o.no === no; }); }
function itemsN(o){ return o.items.reduce(function(s, it){ return s + it.q; }, 0); }
function paidAhead(o){ return o.dep && o.depOk ? o.dep : 0; }
function toCollect(o){ return o.status === 'cancel' ? 0 : Math.max(0, o.total - (o.dep || 0)); }
function digits(ph){ return String(ph || '').replace(/\D/g, '').replace(/^963/, '0'); }
function maskPhone(ph){ const d = digits(ph); return d.length > 7 ? d.slice(0, 4) + ' ••• ' + d.slice(-3) : ph; }
function custStats(ph){
  const d = digits(ph), list = S.orders.filter(function(o){ return digits(o.phone) === d; });
  return {done:list.filter(function(o){ return o.status === 'done'; }).length, refused:list.filter(function(o){ return o.cancelBy === 'refused'; }).length, fails:list.reduce(function(n, o){ return n + (o.fails ? o.fails.length : 0); }, 0)};
}
function custFlag(ph){
  const c = custStats(ph);
  if (c.refused) return '<span class="flag bad">' + ic('info', 14, 2.4) + 'تنبيه: رفض الاستلام ' + (c.refused === 1 ? 'مرة' : c.refused + ' مرات') + ' · أكّد معه على واتساب قبل تجهيز أي طلب</span>';
  if (c.done >= 2) return '<span class="flag ok">' + ic('check', 14, 2.6) + 'زبون موثوق: استلم ' + nq(c.done, F.order) + '</span>';
  return '<span class="flag">' + (c.done ? 'استلم طلبًا واحدًا سابقًا' : 'زبون جديد') + '</span>';
}
function refundFor(o, it, qty){ const line = it.ps * qty, cut = (o.off || 0) + (o.shamOff || 0) + (o.ptsOff || 0), share = cut && o.sub ? Math.round(cut * line / o.sub / 10) * 10 : 0; return {line:line, share:share, net:Math.max(0, line - share)}; }
function retDeadline(o){ const d = new Date(o.delivered); return new Date(d.getFullYear(), d.getMonth(), d.getDate() + 3, 23, 59); }
function canReturn(o){ return o.mine && o.status === 'done' && o.delivered && Date.now() <= retDeadline(o).getTime(); }
function canCancel(o){ return o.mine && !o.sample && (o.status === 'new' || o.status === 'dep') && !(o.dep && (o.depOk || o.shot)); }
function stepIdx(o){ const s = steps(o); for (let i = 0; i < s.length; i++) if (s[i][0] === o.status) return i; return 0; }
function setStatus(o, st){ o.status = st; if (!o.ts) o.ts = {}; o.ts[st] = Date.now(); if (st === 'done') o.delivered = Date.now(); }
function nextStatus(o){ const f = ORDER_FLOW, i = f.indexOf(o.status); return i >= 0 && i < f.length - 1 ? f[i + 1] : null; }
function dot(n){ return n ? '<span class="dot">' + n + '</span>' : ''; }
function clock(){ const d = new Date(); let h = d.getHours() % 12; if (!h) h = 12; $('#clock').textContent = h + ':' + pad2(d.getMinutes()); }
function ago(ts){
  const m = Math.max(0, Math.round((Date.now() - ts) / 60000));
  if (m < 1) return 'الآن'; if (m < 60) return 'منذ ' + nq(m, F.min);
  const h = Math.round(m / 60); if (h < 24) return 'منذ ' + nq(h, F.hour);
  return 'منذ ' + nq(Math.round(h / 24), F.day);
}
function stamp(ts){ return fmtDate(ts) + ' · ' + fmtTime(ts); }
function intl(ph){
  let d = String(ph || '').replace(/[^\d+]/g, '');
  if (d.charAt(0) === '+') d = d.slice(1);
  if (d.indexOf('00') === 0) d = d.slice(2);
  if (/^09\d{8}$/.test(d)) d = '963' + d.slice(1); else if (/^05\d{9}$/.test(d)) d = '90' + d.slice(1);
  return d;
}
function waLink(num, text){ return 'https://wa.me/' + (num ? intl(num) : '') + '?text=' + encodeURIComponent(text); }
/* الزبون خارج سوريا (قرار 17 كانون الأول 2026): رقم دولي مع رمز البلد، والمحافظة تصير 'abroad' مع اسم البلد */
const ABROAD = 'abroad';
function phoneOkAbroad(ph){ const d = String(ph).replace(/[\s\-()]/g, ''); return /^(\+|00)[1-9]\d{7,14}$/.test(d) || phoneOk(ph); }
function isAbroad(x){ return !!x && (x === ABROAD || x.area === ABROAD || x.abroad === true); }
function areaNameOf(o){ if (isAbroad(o)) return 'خارج سوريا' + (o && o.country ? ' · ' + o.country : ''); const a = areaById(o && o.area); return a ? a.n : ''; }
function abroadWaText(o){
  return 'مرحبًا إيبلا شوب، طلبت من خارج سوريا وأريد الاتفاق على الدفع والشحن.\nرقم الطلب: ' + o.no + '\nالبلد: ' + (o.country || '') + '\nالعنوان: ' + (o.addr || '') + '\nالاسم: ' + o.name;
}
function phoneOk(ph){ const d = String(ph).replace(/[\s\-()]/g, ''); return /^(09\d{8}|\+?9639\d{8}|009639\d{8}|05\d{9}|\+?905\d{9})$/.test(d); }
function ltr(s){ return '<span dir="ltr" class="ltr">' + esc(s) + '</span>'; }
function areaName(id){ const a = areaById(id); return a ? a.n : ''; }
function stClass(o){ return {dep:'dep', way:'way', done:'ok2', cancel:'x'}[o.status] || ''; }
function payName(o){ return o.pay === 'sham' ? 'تحويل عبر شام كاش' : 'الدفع عند الاستلام'; }
function mkQR(el, text, size){
  if (!el) return; el.innerHTML = '';
  try { new QRCode(el, {text:text, width:size * 2, height:size * 2, colorDark:'#0B1F1E', colorLight:'#ffffff', correctLevel:QRCode.CorrectLevel.M}); }
  catch (e) { el.textContent = 'QR'; }
}
function readImage(file, max, q, cb){
  if (!file || !/^image\//.test(file.type || 'image/')){ cb(''); return; }
  try {
    const fr = new FileReader();
    fr.onload = function(){
      const im = new Image();
      im.onload = function(){
        try {
          const r = Math.min(1, max / Math.max(im.width || 1, im.height || 1)), c = document.createElement('canvas');
          c.width = Math.max(1, Math.round(im.width * r)); c.height = Math.max(1, Math.round(im.height * r));
          const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height);
          cb(c.toDataURL('image/jpeg', q));
        } catch (e) { cb(String(fr.result || '')); }
      };
      im.onerror = function(){ cb(''); };
      im.src = String(fr.result || '');
    };
    fr.onerror = function(){ cb(''); };
    fr.readAsDataURL(file);
  } catch (e) { cb(''); }
}
function copyText(txt, okMsg){
  try { navigator.clipboard.writeText(txt).then(function(){ toast(okMsg); }, function(){ toast('تعذّر النسخ في هذا المتصفح'); }); } catch (err) { toast('تعذّر النسخ في هذا المتصفح'); }
}

/* ---------- shared pieces ---------- */
/* البند 53: دوائر الألوان على الكرت (حتى 4، والباقي رقم) */
function cardDots(p){
  if (!p.colors || p.colors.length < 2) return '';
  return '<div class="pcdots" aria-label="' + p.colors.length + ' ألوان">' + p.colors.slice(0, 4).map(function(c){ return '<i style="background:' + esc(c[1]) + '"></i>'; }).join('') + (p.colors.length > 4 ? '<small dir="ltr">+' + (p.colors.length - 4) + '</small>' : '') + '</div>';
}
function pcard(p){
  const fav = S.favs.indexOf(p.id) >= 0, out = oos(p.id), b = [];
  if (p.o) b.push('<span class="badge bd-red" dir="ltr">-' + disc(p) + '%</span>');
  const tag = p.nw ? '<div class="tag2 new">وصل حديثًا</div>' : BEST.indexOf(p.id) > -1 && BEST.indexOf(p.id) < 4 ? '<div class="tag2">الأكثر مبيعًا</div>' : '';
  return '<div class="pc"><a href="#p-' + p.id + '"><div class="th"><img src="' + imgSrc(p) + '" alt="' + esc(pN(p)) + '" loading="lazy">' + (out ? '<div class="oos">نفدت الكمية</div>' : '') + '<span class="pseal" title="فحصها شيخ الكار">' + sealBadge(26) + '</span></div>'
    + '<div class="tl">' + b.join('') + '</div><div class="info">' + tag + (p.brand && p.showBrand ? '<div class="pcbrand" data-noi18n>' + esc(p.brand) + '</div>' : '') + '<div class="nm">' + esc(pN(p)) + '</div>'
    + '<div class="pr">' + money(pS(p)) + (p.o ? '<s class="old">' + fmtN(oS(p)) + '</s>' : '') + '</div>' + cardDots(p) + '</div></a>'
    + '<button class="fav' + (fav ? ' on' : '') + '" data-act="fav" data-id="' + p.id + '" aria-pressed="' + fav + '" aria-label="المفضلة: ' + esc(pN(p)) + '"><span>' + ic('heart', 17, 2) + '</span></button>'
    + '<button class="add" data-act="quick" data-id="' + p.id + '" aria-label="أضف ' + esc(pN(p)) + ' للسلة"' + (out ? ' disabled' : '') + '><span>' + ic('plus', 19, 2.6) + '</span></button></div>';
}
function grid(items){ return '<div class="grid">' + items.map(pcard).join('') + '</div>'; }
function row(id, items){ return '<div class="snap row" id="' + id + '" tabindex="0" aria-label="قائمة منتجات">' + items.map(pcard).join('') + '</div>'; }
function rowBtns(id){ return '<span class="rowbtns"><button data-act="rowmv" data-for="' + id + '" data-dir="-1" aria-label="السابق">' + ic('back', 16, 2.4) + '</button><button data-act="rowmv" data-for="' + id + '" data-dir="1" aria-label="التالي">' + ic('chev', 16, 2.4) + '</button></span>'; }
function backBtn(glass){ return '<button class="ib' + (glass ? ' glass' : '') + '" data-act="back" aria-label="رجوع إلى الصفحة السابقة">' + ic('back', 22, 2.2) + '</button>'; }
function homeBtn(glass){ return '<a class="ib home' + (glass ? ' glass' : '') + '" href="#home" aria-label="الصفحة الرئيسية">' + ic('home', 21, 2.1) + '</a>'; }
function tb(title, opts){
  opts = opts || {};
  return '<div class="top">' + (opts.noBack ? '' : backBtn())
    + '<h2>' + title + (opts.sub ? '<small>' + opts.sub + '</small>' : '') + '</h2>' + (opts.end || '') + (opts.noHome ? '' : homeBtn()) + '</div>';
}
function cartBtn(){ return '<a class="ib" href="#cart" data-cartlink aria-label="السلة">' + ic('cart', 22) + dot(cartCount()) + '</a>'; }
function navBar(items, active, aria){
  return '<nav class="nav" aria-label="' + aria + '">' + items.map(function(x){
    const on = x[0] === active;
    return '<a href="#' + x[0] + '"' + (on ? ' class="on" aria-current="page"' : '') + (x[0] === 'cart' ? ' data-cartlink' : '') + '>' + ic(x[1], 24, on ? 2.3 : 2) + x[2] + (x[0] === 'cart' ? dot(cartCount()) : '') + '</a>';
  }).join('') + '</nav>';
}
function nav(active){ return navBar([['home', 'home', 'الرئيسية'], ['cats', 'grid', 'الأقسام'], ['cart', 'cart', 'السلة'], ['favs', 'heart', 'المفضلة'], ['account', 'user', 'حسابي']], active, 'التنقل الرئيسي'); }
function supNav(active){ return navBar([['supplier', 'chart', 'اللوحة'], ['supplier-stock', 'box', 'منتجاتي'], ['statement', 'doc', 'الكشف'], ['account', 'store', 'التطبيق']], active, 'تنقل المورد'); }
function admNav0(active){ let tabs = [['admin', 'chart', 'اللوحة'], ['admin-orders', 'box', 'الطلبات'], ['admin-delivery', 'truck', 'الشحنات'], ['admin-products', 'tag', 'المنتجات'], ['admin-settings', 'gear', 'الإعدادات']]; if (SERVER){ tabs = tabs.filter(function(x){ return allowedRoute(x[0]); }); if (tabs.length < 2) tabs.push(['account', 'user', 'حسابي']); } return navBar(tabs, active, 'تنقل الإدارة'); }
function updateBadges(){
  const n = cartCount();
  $$('[data-cartlink]').forEach(function(a){
    let d = a.querySelector('.dot');
    if (!n){ if (d) d.remove(); return; }
    if (!d){ d = document.createElement('span'); d.className = 'dot'; a.appendChild(d); }
    d.textContent = n;
  });
}
function shareRow(p){
  const url = SITE + '/p/' + p.pub, txt = p.n + ' بـ ' + moneyT(pS(p)) + ' على إيبلا شوب';
  return '<div class="share" aria-label="مشاركة المنتج">'
    + '<a class="wa" href="' + waLink('', txt + '\n' + url) + '" target="_blank" rel="noopener">' + ic('wa', 20) + 'واتساب</a>'
    + '<a class="tg" href="https://t.me/share/url?url=' + encodeURIComponent(url) + '&text=' + encodeURIComponent(txt) + '" target="_blank" rel="noopener">' + ic('send', 20) + 'تلغرام</a>'
    + '<a class="fb" href="https://www.facebook.com/sharer/sharer.php?u=' + encodeURIComponent(url) + '" target="_blank" rel="noopener">' + ic('fb', 20) + 'فيسبوك</a>'
    + '<button data-act="copyLink" data-id="' + p.id + '">' + ic('link', 20) + 'نسخ الرابط</button></div>';
}
function shamBox(amount, upId, shot, txn){
  const realQr = !!S.set.shamQr;
  return '<div class="acct"><div class="qbox' + (realQr ? ' real' : '') + '" id="shQr" aria-label="رمز QR لحساب شام كاش">' + (realQr ? '<a href="' + esc(S.set.shamQr) + '" target="_blank" rel="noopener"><img src="' + esc(S.set.shamQr) + '" alt="رمز QR لحساب شام كاش"></a>' : '') + '</div><div class="t"><b>' + (realQr && S.set.shamName ? 'حساب شام كاش باسم ' + esc(S.set.shamName) : 'حساب «إيبلا شوب» على شام كاش') + '</b>حوّل ' + money(amount) + ' عبر مسح الرمز من تطبيق شام كاش.' + (realQr ? '' : '<br><span class="muted" style="font-size:12.5px">رمز QR تجريبي · يُضاف باركود الحساب من الإعدادات</span>') + '</div></div>'
    + '<div class="acctbtns">' + (realQr ? '<button type="button" class="btn sm line" data-x="saveqr">' + ic('upload', 18) + 'احفظ الباركود</button>' : '<button type="button" class="btn sm line" data-act="saveQr">' + ic('upload', 18) + 'احفظ الباركود</button>') + '</div>'
    + '<p class="muted" style="font-size:12px;margin-top:6px">تتسوّق من الهاتف نفسه؟ احفظ الباركود، ثم افتحه من تطبيق شام كاش بخيار المسح من الصور.</p>'
    + (upId ? '<label class="upl" style="margin-top:10px">' + (shot ? '<img src="' + esc(shot) + '" alt="صورة إشعار التحويل">تم رفع الإشعار · تغييره' : ic('upload', 22) + 'ارفع صورة إشعار التحويل') + '<input type="file" accept="image/*" id="' + upId + '"></label>'
      + '<div class="fld" style="margin-top:10px"><label for="' + upId + 'Txn">آخر 4 أرقام من رقم العملية <span class="muted" style="font-weight:600">(يسرّع التأكيد)</span></label><input id="' + upId + 'Txn" data-txn="1" type="text" inputmode="numeric" maxlength="4" dir="ltr" autocomplete="off" placeholder="••••" value="' + esc(txn || '') + '"></div>' : '');
}
function invoiceHtml(o){
  const rows = o.items.map(function(it){
    const p = PMAP[it.id], v = varText(p, it.ci, it.sz);
    return '<tr><td>' + esc(pN(p)) + (v ? '<br><span style="color:#666">' + v + '</span>' : '') + '<br><span style="color:#666" dir="ltr">' + p.pub + '</span></td><td class="n">' + it.q + ' × ' + fmtN(it.ps) + '</td><td class="n">' + money(it.ps * it.q) + '</td></tr>';
  }).join('');
  const a = areaById(o.area);
  return '<div class="inv"><div class="ih">' + logo(40) + '<div><b>إيبلا شوب</b><small>فحصها شيخ الكار… ووصلت لباب الدار</small></div><div style="margin-inline-start:auto;text-align:end;font-size:12.5px;line-height:1.4">فاتورة<br><b style="font-size:15px;color:#1b1c1e" dir="ltr">' + o.no + '</b></div></div>'
    + '<div style="margin-top:8px"><div class="row2"><span>التاريخ</span><span>' + fmtDate(o.placed) + '</span></div><div class="row2"><span>الزبون</span><span>' + esc(o.name) + ' · ' + ltr(maskPhone(o.phone)) + '</span></div><div class="row2"><span>التوصيل</span><span>' + (a ? a.n : '') + '</span></div></div>'
    + '<table>' + rows + '</table>'
    + (o.off ? '<div class="row2"><span>الخصم</span><span class="disc">' + money(o.off) + '</span></div>' : '')
    + '<div class="row2" style="font-size:15px"><b>الإجمالي</b><b>' + money(o.total) + '</b></div>'
    + (o.dep ? '<div class="row2"><span>' + (o.depFull ? 'التحويل' : 'دفعة مسبقة') + ' عبر شام كاش' + (o.depOk ? ' (مدفوع)' : ' (بانتظار التأكيد)') + '</span><span>' + money(o.dep) + '</span></div>' : '')
    + '<div class="row2" style="font-size:15px;border-top:1px dashed #ccc;margin-top:4px;padding-top:6px"><b>للتحصيل عند الاستلام</b><b>' + money(toCollect(o)) + '</b></div>'
    + '<div class="qrw"><div class="q" id="invQr"></div><div>امسح الرمز للتحقق من أصالة الفاتورة. لا تظهر تفاصيل الطلب إلا بعد إدخال آخر 4 أرقام من هاتف الزبون.<br>الاستبدال خلال 3 أيام من التسليم مع هذه الفاتورة.<br><b>eblashop.com</b></div></div></div>';
}

/* ---------- toast & sheets ---------- */
let toastT = 0;
function toast(msg, label, fn){
  clearTimeout(toastT);
  toastEl.innerHTML = '<div class="tt"><span>' + esc(msg) + '</span>' + (label ? '<button type="button" id="tact">' + esc(label) + '</button>' : '') + '</div>';
  if (label){ $('#tact').addEventListener('click', function(){ toastEl.innerHTML = ''; fn(); }); }
  toastT = setTimeout(function(){ toastEl.innerHTML = ''; }, 3600);
}
let opener = null;
function openSheet(title, body){
  opener = document.activeElement;
  layer.innerHTML = '<div class="dim" data-act="close"></div><div class="sheet"><div class="grab"></div><div class="sh"><h3 id="shT">' + title + '</h3><button class="ib" data-act="close" aria-label="إغلاق">' + ic('x', 20, 2.2) + '</button></div>' + body + '</div>';
  layer.setAttribute('aria-labelledby', 'shT');
  layer.classList.add('open');
  const f = layer.querySelector('.sheet');
  if (f){ f.setAttribute('tabindex', '-1'); try { f.focus({preventScroll:true}); } catch (e) {} }
}
function closeSheet(silent){
  if (!layer.classList.contains('open')) return;
  layer.classList.remove('open'); layer.innerHTML = '';
  if (!silent && opener && document.contains(opener)) try { opener.focus({preventScroll:true}); } catch (e) {}
}
function sheetSort(){
  const o = [['best', 'الأكثر مبيعاً'], ['low', 'السعر: من الأقل'], ['high', 'السعر: من الأعلى'], ['new', 'الأحدث']];
  openSheet('ترتيب حسب', '<div class="opts">' + o.map(function(x){
    const on = S.list.sort === x[0];
    return '<button class="optc' + (on ? ' on' : '') + '" data-act="setSort" data-v="' + x[0] + '" aria-pressed="' + on + '"><span class="rd"></span><span class="t"><b>' + x[1] + '</b></span></button>';
  }).join('') + '</div>');
}
function sheetConfirm(title, text, okLabel, act, data){
  openSheet(title, '<p style="font-size:15px">' + text + '</p><div style="display:flex;gap:10px;margin-top:16px"><button class="btn" data-act="' + act + '"' + (data ? ' data-id="' + data + '"' : '') + '>' + okLabel + '</button><button class="btn line" data-act="close">لا، تراجع</button></div>');
}
function retPolicyBody(){
  return '<ul class="cond">'
    + '<li>' + ic('check', 18, 2.6) + '<span>خلال <b>3 أيام من يوم التسليم</b>.</span></li>'
    + '<li>' + ic('check', 18, 2.6) + '<span>أن تكون القطعة سليمة ولم يُنزع تغليفها.</span></li>'
    + '<li>' + ic('check', 18, 2.6) + '<span><b>الألبسة والأحذية:</b> دون استعمال، ومع بقاء البطاقة عليها.</span></li>'
    + '<li>' + ic('check', 18, 2.6) + '<span><b>الأجهزة:</b> العلبة والختم سليمان مع جميع الملحقات.</span></li>'
    + '<li>' + ic('check', 18, 2.6) + '<span>إرفاق الفاتورة (أو رمز QR) أو رقم الطلب.</span></li>'
    + '<li>' + ic('shield', 18, 2.2) + '<span><b>إذا كان فيها عيب أو وصلتك بالخطأ:</b> نبدّلها أو نعيد مبلغها، وجميع التكاليف علينا.</span></li></ul>'
    + '<h4 class="h4" style="margin-top:16px;font-size:15px">لا تُرجَع بعد فتحها</h4><div class="never">' + NEVER_RETURN.map(function(x){ return '<span>' + x + '</span>'; }).join('') + '</div>';
}
function sheetRetPolicy(){ openSheet('شروط الإرجاع والاستبدال', retPolicyBody()); }
function sheetShare(p){ openSheet('شارك المنتج', '<div style="display:flex;gap:12px;align-items:center"><img src="' + imgSrc(p) + '" alt="" style="width:60px;height:60px;border-radius:12px;object-fit:cover;background:var(--thumb)"><div style="flex:1;line-height:1.35"><b>' + esc(pN(p)) + '</b><div>' + money(pS(p)) + '</div></div></div>' + shareRow(p)); }
function sheetInvoice(o){
  const team = !SERVER || (typeof isStaff === 'function' && isStaff());
  openSheet('الفاتورة ورمز QR', invoiceHtml(o) + (team ? '<p class="pnote" style="margin:10px 0 0">تُطبع وتُلصق على الكيس أو العلبة.</p>' : '') + '<button class="btn line" style="width:100%;margin-top:10px" data-act="printInv">' + ic('print', 20) + (team ? 'اطبع الملصق' : 'اطبع الفاتورة') + '</button>');
  mkQR($('#invQr'), SITE + '/o/' + o.no, 96);
}
const SIZE_TABLES = {
  top:[['المقاس', 'عرض الصدر', 'الطول'], ['S', '96 سم', '68 سم'], ['M', '102 سم', '70 سم'], ['L', '108 سم', '72 سم'], ['XL', '114 سم', '74 سم'], ['XXL', '120 سم', '76 سم']],
  waist:[['المقاس', 'محيط الخصر'], ['30', '76 سم'], ['32', '81 سم'], ['34', '86 سم'], ['36', '91 سم'], ['38', '97 سم']],
  suit:[['المقاس', 'عرض الصدر'], ['48', '96 سم'], ['50', '100 سم'], ['52', '104 سم'], ['54', '108 سم'], ['56', '112 سم']],
  shoe:[['المقاس', 'طول القدم'], ['39', '24.5 سم'], ['40', '25.2 سم'], ['41', '25.9 سم'], ['42', '26.6 سم'], ['43', '27.3 سم'], ['44', '28 سم'], ['45', '28.7 سم']],
  kids:[['المقاس', 'طول الطفل'], ['4-5 سنوات', '104–110 سم'], ['6-7 سنوات', '116–122 سم'], ['8-9 سنوات', '128–134 سم'], ['10-11 سنة', '140–146 سم']]
};
function suggestSize(p, h, w){
  if (!p.sizes || !h || !w) return null;
  if (p.fit === 'top'){ let i = w < 62 ? 0 : w < 74 ? 1 : w < 86 ? 2 : w < 98 ? 3 : 4; if (h >= 186 && i < 4) i++; const s = SZ[i]; return p.sizes.indexOf(s) >= 0 ? s : p.sizes[p.sizes.length - 1]; }
  if (p.fit === 'waist'){ const i = w < 64 ? 0 : w < 74 ? 1 : w < 84 ? 2 : w < 95 ? 3 : 4; return p.sizes[Math.min(i, p.sizes.length - 1)]; }
  if (p.fit === 'suit'){ const i = w < 66 ? 0 : w < 76 ? 1 : w < 86 ? 2 : w < 97 ? 3 : 4; return p.sizes[Math.min(i, p.sizes.length - 1)]; }
  return null;
}
function sizeTable(p){
  const t = SIZE_TABLES[p.fit || 'kids'];
  return '<div class="specs" style="margin-top:14px">' + t.map(function(r, i){
    return '<div' + (i === 0 ? ' style="font-weight:800"' : '') + '>' + r.map(function(c, j){ return j === 0 ? '<b style="text-align:start">' + c + '</b>' : '<span>' + c + '</span>'; }).join('') + '</div>';
  }).join('') + '</div>';
}
function sheetSize(p){
  const canSuggest = p.fit === 'top' || p.fit === 'waist' || p.fit === 'suit';
  let body = '';
  if (canSuggest){
    body += '<form id="szForm" novalidate><div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">'
      + '<div class="fld" id="fh"><label for="szH">طولك (سم)</label><input id="szH" type="number" inputmode="numeric" min="120" max="220" placeholder="مثلاً 175" value="' + esc(S.prof.h || '') + '"><div class="err">بين 120 و 220</div></div>'
      + '<div class="fld" id="fw" style="margin-top:0"><label for="szW">وزنك (كغ)</label><input id="szW" type="number" inputmode="numeric" min="30" max="180" placeholder="مثلاً 78" value="' + esc(S.prof.w || '') + '"><div class="err">بين 30 و 180</div></div></div>'
      + '<button class="btn" style="width:100%;margin-top:12px">' + ic('ruler', 20) + 'اقترح مقاسي</button></form><div id="szRes"></div>';
  } else {
    body += '<p class="muted" style="font-size:14px">' + (p.fit === 'shoe' ? 'قِس طول قدمك من الكعب إلى آخر إصبع، وقارنه بالجدول.' : 'المقاسات حسب عمر الطفل وطوله. إذا كان بين مقاسين، فاختر الأكبر.') + '</p>';
  }
  body += sizeTable(p) + '<p class="pnote" style="margin:12px 0 0">' + ic('swap', 16) + 'إذا لم يناسبك المقاس، يمكنك استبداله خلال 3 أيام من التسليم.</p>';
  openSheet('دليل المقاسات', body);
  S.qsz = p.id;
}
function sheetQuick(p){
  S.qs = {id:p.id, ci:(S.sel[p.id] && S.sel[p.id].ci) || 0, sz:(S.sel[p.id] && S.sel[p.id].sz) || ''};
  renderQuick();
}
function renderQuick(){
  const q = S.qs, p = PMAP[q.id];
  let body = '<div style="display:flex;gap:12px;align-items:center"><img src="' + imgSrc(p, q.ci) + '" alt="" style="width:72px;height:72px;border-radius:14px;object-fit:cover;background:var(--thumb)"><div style="flex:1;line-height:1.35"><b style="font-size:15px">' + esc(pN(p)) + '</b><div>' + money(pS(p)) + '</div></div></div>';
  if (p.colors) body += '<div class="opt"><div class="lab"><div>اللون: <span>' + p.colors[q.ci][0] + '</span></div></div><div class="sw">' + p.colors.map(function(c, i){ return '<button data-act="qcolor" data-ci="' + i + '" class="' + (i === q.ci ? 'on' : '') + '" aria-label="' + c[0] + '" aria-pressed="' + (i === q.ci) + '"><i style="background:' + c[1] + '"></i></button>'; }).join('') + '</div></div>';
  if (p.sizes) body += '<div class="opt"><div class="lab"><div>المقاس: <span>' + (q.sz || 'اختر') + '</span></div></div><div class="szs" id="qszs">' + p.sizes.map(function(z){ const off = oosSz(p.id, z); return '<button data-act="qsize" data-sz="' + z + '" class="' + (z === q.sz ? 'on' : '') + (off ? ' off' : '') + '" aria-pressed="' + (z === q.sz) + '"' + (off ? ' disabled' : '') + '>' + z + '</button>'; }).join('') + '</div></div>';
  body += '<button class="btn acc" style="width:100%;margin-top:16px" data-act="qadd">' + ic('cart', 20) + 'أضف إلى السلة</button>';
  if (layer.classList.contains('open') && $('#shT')){ layer.querySelector('.sheet').innerHTML = '<div class="grab"></div><div class="sh"><h3 id="shT">اختر المواصفات</h3><button class="ib" data-act="close" aria-label="إغلاق">' + ic('x', 20, 2.2) + '</button></div>' + body; }
  else openSheet('اختر المواصفات', body);
}
function sheetFeedback(){
  openSheet('رأيك يهمنا', '<p class="muted" style="font-size:14px">اكتب لنا أي ملاحظة أو اقتراح. للشكاوى العاجلة تواصل مع خدمة العملاء عبر واتساب.</p><label class="sr" for="fbIn">ملاحظتك</label><textarea id="fbIn" placeholder="مثلًا: أتمنى أن تضيفوا قسم…"></textarea><div class="err" id="fbErr">اكتب ملاحظتك أولًا</div>'
    + '<button class="btn" style="width:100%;margin-top:12px" data-act="sendFb">' + ic('send', 20) + 'إرسال</button>'
    + '<a class="btn line" style="width:100%;margin-top:8px" href="' + waLink(S.set.waS, 'مرحبًا خدمة عملاء إيبلا شوب، لدي شكوى/استفسار:') + '" target="_blank" rel="noopener">' + ic('wa', 20) + 'خدمة العملاء والشكاوى</a>');
}
function sheetTour(){
  openSheet('جولة سريعة في التطبيق', '<div class="opts">' + TOUR.map(function(x, i){ return '<button class="optc" data-tourgo="' + x[0] + '"><span class="badge bd-p" style="width:26px;justify-content:center">' + (i + 1) + '</span><span class="t"><b>' + x[1] + '</b><span>' + x[2] + '</span></span>' + ic('chev', 18, 2.2) + '</button>'; }).join('') + '</div>');
}

/* ---------- carousels ---------- */
function carIdx(el){
  const r = el.getBoundingClientRect(), cx = r.left + r.width / 2; let best = 0, bd = 1e9;
  Array.prototype.forEach.call(el.children, function(c, i){ const cr = c.getBoundingClientRect(), d = Math.abs(cr.left + cr.width / 2 - cx); if (d < bd){ bd = d; best = i; } });
  return best;
}
function carGo(el, i, smooth){
  const c = el.children[Math.max(0, Math.min(el.children.length - 1, i))]; if (!c) return;
  const r = el.getBoundingClientRect(), cr = c.getBoundingClientRect();
  el.scrollBy({left:(cr.left + cr.width / 2) - (r.left + r.width / 2), behavior:smooth ? 'smooth' : 'auto'});
}
function rowMove(el, dir){ el.scrollBy({left:-dir * el.clientWidth * 0.8, behavior:'smooth'}); }
function autoCar(el){
  if (!el || el.children.length < 2) return;
  try { if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return; } catch (e) {}
  let stop = false;
  const halt = function(){ stop = true; };
  ['pointerdown', 'touchstart', 'wheel', 'focusin', 'keydown'].forEach(function(ev){ el.addEventListener(ev, halt, {passive:true}); });
  const sec = el.closest('.banner'); if (sec) sec.addEventListener('click', halt);
  const iv = setInterval(function(){
    if (!document.contains(el)){ clearInterval(iv); return; }
    if (stop || document.hidden || layer.classList.contains('open')) return;
    carGo(el, (carIdx(el) + 1) % el.children.length, true);
  }, 5000);
}
function watchCar(el, dotsEl, onIdx){
  if (!el) return; let t = 0;
  el.addEventListener('scroll', function(){
    clearTimeout(t);
    t = setTimeout(function(){
      const i = carIdx(el);
      if (dotsEl) Array.prototype.forEach.call(dotsEl.children, function(d, k){ d.classList.toggle('on', k === i); });
      if (onIdx) onIdx(i);
    }, 90);
  }, {passive:true});
}
