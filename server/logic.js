/* قواعد إيبلا شوب على الخادم: الأسعار، إنشاء الطلبات، ومن يحق له تعديل ماذا. */
'use strict';
const crypto = require('crypto');

/* التوصيل كله مع شركة شحن: دورا «المندوب» و«وكيل المركز» أُلغيا (قرار 8 كانون الأول 2026) */
const ROLES = { owner: 'صاحب المتجر', staff: 'موظف', supplier: 'مورد' };
/* نوصل إلى كل سوريا مع أريافها: المحافظات الأربع عشرة. المنطقة الشرقية (east) مدتها 4 إلى 6 أيام، والباقي 2 إلى 4 */
const AREAS = {
  damascus: { n: 'دمشق', t: 'hand' }, rif: { n: 'ريف دمشق', t: 'hand' }, aleppo: { n: 'حلب', t: 'hand' }, idlib: { n: 'إدلب', t: 'hand' },
  homs: { n: 'حمص', t: 'hand' }, hama: { n: 'حماة', t: 'hand' }, latakia: { n: 'اللاذقية', t: 'hand' }, tartus: { n: 'طرطوس', t: 'hand' },
  daraa: { n: 'درعا', t: 'hand' }, sweida: { n: 'السويداء', t: 'hand' }, quneitra: { n: 'القنيطرة', t: 'hand' },
  deir: { n: 'دير الزور', t: 'hand', east: true }, raqqa: { n: 'الرقة', t: 'hand', east: true }, hasaka: { n: 'الحسكة', t: 'hand', east: true }
};
/* رموز المناطق القديمة (قبل التوصيل لكل سوريا) تُقرأ بمحافظتها */
const OLD_AREAS = { dana: 'idlib', sarmada: 'idlib', tal: 'aleppo' };
function areaId(id){ id = String(id || ''); return OLD_AREAS[id] || id; }
function areaDays(id){ const a = AREAS[areaId(id)]; return a && a.east ? '4-6' : '2-4'; }
/* لا كوبونات حاليًا. تُضاف لاحقًا من لوحة الإدارة. */
const COUPONS = {};
/* بلا عربون: الطلب الذي يزيد على هذا الحد يحتاج تأكيد الزبون على واتساب قبل التجهيز (قرار 12 كانون الأول 2026) */
const BIG_USD = 50;
const FLOW = ['dep', 'new', 'prep', 'way', 'done'];

function normPhone(p){
  let d = String(p || '').replace(/\D/g, '');
  if (d.indexOf('00963') === 0) d = d.slice(5); else if (d.indexOf('963') === 0 && d.length === 12) d = d.slice(3);
  if (d.length === 9 && d[0] === '9') d = '0' + d;
  /* رقم دولي مكتوب بـ 00: يُحفظ بلا الصفرين، كما لو كُتب بـ + */
  if (/^00[1-9]\d{7,14}$/.test(d)) d = d.slice(2);
  return d;
}
function phoneOk(ph){ const d = String(ph).replace(/[\s\-()]/g, ''); return /^(09\d{8}|\+?9639\d{8}|009639\d{8}|05\d{9}|\+?905\d{9})$/.test(d); }
/* الزبون خارج سوريا: رقم دولي مع رمز البلد (قرار 17 كانون الأول 2026) */
function phoneOkAbroad(ph){ const d = String(ph).replace(/[\s\-()]/g, ''); return /^(\+|00)[1-9]\d{7,14}$/.test(d); }
const ABROAD = 'abroad';
const fmtN = n => Math.round(n).toLocaleString('en-US');
/* المبالغ داخليًا بالسنت: 1250 تُكتب ‎$12.50 */
const usdT = c => '$' + (Math.round(c) / 100).toLocaleString('en-US', { maximumFractionDigits: 2 });

function defaultSettings(ownerPhone){
  return {
    /* الجملة: كل المبالغ داخليًا بالسنت الأمريكي (rate ثابت 100)، وتظهر بالدولار */
    rate: 100, loy: { on: false }, waO: ownerPhone, waS: ownerPhone,
    shamAcct: '46b21cab0b805c9fe9c8c234eea607d4', shamName: 'أحمد محمد أديب الصن', shamQr: '/img/shamqr',
    aiImg: 'gemini', aiTxt: 'claude', staff: [], bigUsd: BIG_USD, shipCo: '', trkUrl: '',
    /* جدول الشحن فارغ إلى أن يُدخل المدير أجور المحافظات. بلا سعر تظهر الأجرة للزبون «نؤكدها معك» */
    ship: { carriers: [{ id: 'c1', n: 'التوصيل', on: true, rates: [] }], tr: { on: false, rates: [] }, rules: [] }
  };
}
/* ما يصل للزبون من الإعدادات: عروض الواجهة وصور الأقسام منها، لأن المالك يخصّصها ليراها الزبون */
const PUBLIC_SET = ['rate', 'waO', 'waS', 'shamAcct', 'shamName', 'shamQr', 'dlvFee', 'ship', 'loy', 'shamDisc', 'txt', 'areas', 'retFeeUsd', 'appVer', 'slides', 'catImg', 'bigUsd', 'shipCo', 'trkUrl', 'deal'];
/* المورد يرى أيضًا جدول عمولات الأصناف ليفهم كشفه */
const SUP_SET = ['catComm'];
function settingsFor(role, set){
  if (role === 'owner' || role === 'staff') return set;
  const o = {}; PUBLIC_SET.concat(role === 'supplier' ? SUP_SET : []).forEach(k => { if (set[k] !== undefined) o[k] = set[k]; }); o.staff = []; return o;
}
/* عمولة كل مورد (نسبة مئوية) من الإعدادات، والافتراضي 15% */
function commOf(set, sup){ const v = set && set.supComm ? Number(set.supComm[sup]) : NaN; return v >= 0 && v <= 90 ? v : 15; }
/* هل للمورد نسبة خاصة متفق عليها؟ إن لم توجد تُحسب عمولته حسب صنف كل منتج (set.catComm) */
function supHasComm(set, sup){ return !!(set && set.supComm && set.supComm[sup] !== undefined && set.supComm[sup] !== null); }
/* المنتج كما يصل للزبون والمندوب: بلا رمز المورد ولا الرمز الداخلي، وبلا الماركة إن كانت مخفية.
   المنتج المخفي أو المحذوف يبقى باسمه وصورته فقط حتى تظهر الطلبات القديمة سليمة. */
const RET_TYPES = ['sealed', 'wear', 'no'];
/* opt.orig: بلد المنشأ يلزم المتصفح فقط حين يكون للشحن من تركيا تسعير خاص، وإلا لا يُرسَل للزبون */
/* الجملة: السعر لا يخرج من الخادم إلا لتاجر وافقت عليه الإدارة (opt.tr.st === 'ok').
   تاجر التصدير يصله سعر التصدير (pe) مكان السعر، والمحلي سعره المحلي. لا يصل السعران معًا لأحد غير الفريق. */
function jPrice(o, tr){
  if (!(tr && tr.st === 'ok')){ delete o.p; delete o.ps; delete o.o; delete o.os; delete o.pe; o.lock = true; return o; }
  if (tr.kind === 'export' && Number(o.pe) > 0){ o.p = Number(o.pe); o.o = 0; }
  delete o.pe; o.ps = 0; o.os = 0; return o;
}
function productFor(role, p, opt){
  if (role === 'owner' || role === 'staff' || role === 'supplier') return p;
  const tr = opt && opt.tr;
  if (p.hid || p.gone) return jPrice({ id: p.id, n: p.n, ne: p.ne || '', cat: p.cat, p: p.p, ps: p.ps || 0, pe: p.pe || 0, imgs: (p.imgs || []).slice(0, 1), custom: true, hid: true, gone: !!p.gone }, tr);
  const o = Object.assign({}, p); delete o.sup; delete o.sku;
  /* طريقة البيع وسعر المورد داخليان: لا يصلان للزبون */
  delete o.sm; delete o.sc;
  if (!o.showBrand) delete o.brand;
  if (!(opt && opt.orig)) delete o.orig;
  return jPrice(o, tr);
}
/* سعر القطعة للتاجر حسب نوع حسابه: التصدير بسعر التصدير إن وُجد */
function priceFor(p, kind){ return kind === 'export' && Number(p.pe) > 0 ? Number(p.pe) : Number(p.p) || 0; }

/* ---- prices: same formulas as the app ---- */
function syp(usd, rate){ return Math.round(usd * rate / 10) * 10; }
function pS(p, rate){ return p.ps ? p.ps : syp(p.p, rate); }
function couponOff(code, sub, rate){ const c = COUPONS[code]; if (!c) return 0; return Math.min(syp(c.maxUsd, rate), Math.round(sub * c.pct / 100 / 10) * 10); }
/* الطلب الكبير: الحد من الإعدادات (الافتراضي 50 دولارًا). لا يُطلب أي مبلغ مسبق، فقط تأكيد على واتساب */
function needsConfirm(total, rate, set){
  const usd = Number(set && set.bigUsd) > 0 ? Number(set.bigUsd) : BIG_USD;
  return total > syp(usd, rate);
}
function out(stock, p, sz){
  if (stock[p.id] === false) return true;
  if (sz && stock[p.id + '|' + sz] === false) return true;
  return !!(p.sizes && p.sizes.length && p.sizes.every(z => stock[p.id + '|' + z] === false));
}

function buildOrder(b, prods, stock, set){
  const rate = 100;
  const name = String(b.name || '').trim().slice(0, 60), phone = String(b.phone || '').trim().slice(0, 20);
  const aid = areaId(b.area);
  const ex = (Array.isArray(set.areas) ? set.areas : []).find(a => a && a.id === aid);
  const abroad = aid === ABROAD;
  const area = abroad ? { n: 'خارج سوريا', t: 'abroad' } : AREAS[aid] || (ex ? { n: ex.n, t: 'hand' } : null);
  const country = abroad ? String(b.country || '').trim().slice(0, 40) : '';
  if (name.length < 2) return { error: 'اكتب الاسم' };
  if (abroad ? !(phoneOkAbroad(phone) || phoneOk(phone)) : !phoneOk(phone)) return { error: abroad ? 'اكتب رقمك مع رمز البلد، مثال: +49 151 234 5678' : 'رقم الهاتف غير صحيح' };
  if (!area) return { error: 'اختر المحافظة' };
  if (abroad && country.length < 2) return { error: 'اكتب اسم البلد' };
  const addr = String(b.addr || '').trim().slice(0, 200);
  if (addr.length < 6) return { error: 'اكتب العنوان' };
  const raw = Array.isArray(b.items) ? b.items.slice(0, 60) : [];
  if (!raw.length) return { error: 'السلة فارغة' };
  const items = [];
  for (const x of raw){
    const p = prods[x.id];
    if (!p || p.hid || p.gone) return { error: 'منتج في السلة لم يعد متوفرًا، احذفه وأعد المحاولة' };
    const q = Math.max(1, Math.min(99999, parseInt(x.q, 10) || 1));
    const moq = Math.max(1, parseInt(p.moq, 10) || 1);
    if (q < moq) return { error: 'أقل كمية لـ «' + p.n + '» هي ' + moq + ' ' + (p.unit || 'قطعة') };
    const sz = typeof x.sz === 'string' ? x.sz.slice(0, 20) : '';
    if (p.sizes && p.sizes.length && p.sizes.indexOf(sz) < 0) return { error: 'اختر المقاس لـ ' + p.n };
    const ci = p.colors && p.colors[x.ci] ? x.ci : 0;
    if (out(stock, p, sz)) return { error: 'نفد «' + p.n + '»' + (sz ? ' بمقاس ' + sz : '') + '، احذفه من السلة' };
    items.push({ id: p.id, ci, sz, q, ps: syp(priceFor(p, b._kind), rate) });
  }
  const sub = items.reduce((s, it) => s + it.ps * it.q, 0);
  const coupon = COUPONS[b.coupon] ? b.coupon : '';
  const off = coupon ? couponOff(coupon, sub, rate) : 0;
  const total = Math.max(0, sub - off);
  /* خارج سوريا: طريقة الدفع والشحن تُتفق على واتساب، فلا تحويل مسبق هنا */
  /* الجملة: طريقة واحدة فقط، الدفع عند الاستلام عبر شركة الشحن. لا بيع بالآجل ولا دفع مسبق */
  const pay = 'cod';
  /* بلا عربون. dep يبقى فقط للتحويل الكامل عبر شام كاش، و conf للطلب الكبير الذي ينتظر تأكيد واتساب */
  const dep = pay === 'sham' ? total : 0, conf = abroad || (pay !== 'sham' && needsConfirm(total, rate, set));
  const now = Date.now();
  const o = {
    area: aid, abroad: abroad || undefined, country: country || undefined, name, phone, addr, note: String(b.note || '').trim().slice(0, 300), items, coupon, sub, off, total, pay,
    dep, depFull: pay === 'sham', depOk: false, conf, shot: typeof b.shot === 'string' ? b.shot : '', txn: String(b.txn || '').replace(/\D/g, '').slice(0, 4),
    rate, placed: now, status: dep || conf ? 'dep' : 'new', ts: {}
  };
  o.ts[o.status] = now;
  return { order: o };
}
function orderText(o, prods){
  const n = o.items.reduce((s, it) => s + it.q, 0);
  return 'طلب جديد ' + o.no + ' · ' + (o.abroad ? 'خارج سوريا' : AREAS[areaId(o.area)] ? AREAS[areaId(o.area)].n : '') + ' · ' + n + ' وحدة · ' + usdT(o.total) + ' · ' + (o.pay === 'sham' ? 'شام كاش' : 'الدفع عند الاستلام')
    + (o.abroad ? ' · خارج سوريا (' + (o.country || '') + '): الشحن والدفع بالاتفاق على واتساب' : o.conf ? ' · بانتظار تأكيد الزبون على واتساب' : '') + '\n' + o.name + ' · ' + o.phone
    + '\n' + o.items.map(it => '- ' + (prods[it.id] ? prods[it.id].n : it.id) + (it.sz ? ' (' + it.sz + ')' : '') + ' × ' + it.q).join('\n');
}
function payRecText(o){
  const r = o.payRec || {}, m = { cash: 'نقدًا', sham: 'شام كاش', card: 'بطاقة إيبلا شوب' };
  const rem = Math.max(0, o.total - (o.dep || 0));
  if (!rem && !r.m) return 'مدفوع مسبقًا عبر شام كاش';
  return (m[r.m] || '') + (r.m === 'cash' && r.amt ? ' · ' + r.amt + ' ' + (r.cur || '') : '') + (r.by === 'ship' ? ' · تحصّله شركة الشحن' : '');
}

/* ---- what each role sees of an order ---- */
function orderFor(role, me, dev, row, products){
  const o = Object.assign({}, row.data);
  const mine = !!(dev && row.dev === dev) || !!(me && me.role === 'cust' && row.data.uid === me.phone);
  delete o.code;
  if (role === 'customer') return mine ? Object.assign(o, { mine: true }) : null;
  /* رمز الاستلام أُلغي: لا يخرج حتى من الطلبات القديمة */
  if (role === 'owner' || role === 'staff') return Object.assign(o, { mine });
  if (role === 'supplier'){
    if (['new', 'prep', 'way', 'done'].indexOf(o.status) < 0) return null;
    const its = o.items.filter(it => products && (products.find ? products.find(r => r.id === it.id && r.data.sup === me.sup) : false));
    if (!its.length) return null;
    return { no: o.no, items: its, status: o.status, placed: o.placed, ts: o.ts, delivered: o.delivered, area: o.area, total: its.reduce((s, it) => s + it.ps * it.q, 0), sub: 0, off: 0, dep: 0 };
  }
  return null;
}

/* ---- created documents ---- */
function buildCreate(coll, b){
  const now = Date.now();
  if (coll === 'reqs'){
    const name = String(b.name || '').trim().slice(0, 60), phone = String(b.phone || '').trim().slice(0, 20), text = String(b.text || '').trim().slice(0, 600);
    if (name.length < 2 || !phoneOk(phone)) return { error: 'اكتب اسمك ورقمك' };
    if (!text && !b.img) return { error: 'أرفق صورة أو اكتب وصفًا' };
    return { doc: { name, phone, text, img: typeof b.img === 'string' ? b.img : '', at: now } };
  }
  if (coll === 'fb'){
    const type = b.type === 'rate' ? 'rate' : 'gen';
    const text = String(b.text || '').trim().slice(0, 500);
    if (type === 'gen' && text.length < 2) return { error: 'اكتب ملاحظتك' };
    const doc = { type, text, at: now };
    if (type === 'rate'){ doc.order = String(b.order || '').slice(0, 20); doc.stars = Math.max(1, Math.min(5, parseInt(b.stars, 10) || 5)); }
    return { doc };
  }
  if (coll === 'returns'){
    const doc = { order: String(b.order || '').slice(0, 20), item: String(b.item || '').slice(0, 40), qty: Math.max(1, Math.min(20, parseInt(b.qty, 10) || 1)),
      reason: String(b.reason || '').slice(0, 80), type: b.type === 'ex' ? 'ex' : 'rf', sz: String(b.sz || '').slice(0, 20), photo: typeof b.photo === 'string' ? b.photo : '',
      refund: 0, share: 0, at: now, st: 'new' };
    if (!doc.order || !doc.item || !doc.reason) return { error: 'أكمل بيانات الإرجاع' };
    return { doc };
  }
  return { error: 'غير معروف' };
}
function createText(coll, d){
  if (coll === 'reqs') return 'طلب خاص ' + d.no + ' من «اطلبه منا» · ' + d.name + ' · ' + d.phone + (d.img ? ' · مع صورة' : '') + (d.text ? '\n' + d.text.slice(0, 200) : '');
  if (coll === 'returns') return 'طلب ' + (d.type === 'ex' ? 'استبدال' : 'إرجاع') + ' ' + d.no + ' للطلب ' + d.order + ' · ' + d.reason;
  return d.type === 'rate' ? 'تقييم ' + d.stars + '★ للطلب ' + d.order + (d.text ? ' · ' + d.text.slice(0, 120) : '') : 'ملاحظة جديدة من زبون: ' + d.text.slice(0, 160);
}
function countVotes(list){ const c = {}; list.forEach(v => Object.keys(v.cats || {}).forEach(k => { c[k] = (c[k] || 0) + 1; })); return c; }

/* ---- edits: merge only what the role may change ---- */
const STAFF_ORDER = ['status', 'ts', 'depOk', 'cancelBy', 'fails', 'carrierName', 'trk', 'trkSt'];
function pickFields(cur, next, fields){
  const o = Object.assign({}, cur);
  fields.forEach(k => { if (next[k] !== undefined) o[k] = next[k]; });
  return o;
}
function supOfKey(k, prods){ const id = String(k).split('|')[0]; return prods[id] ? prods[id].sup : null; }

function applyEdit(x){
  const { role, me, dev, coll, id, cur, next, del, prods } = x;
  const staff = role === 'owner' || role === 'staff';
  if (!next || typeof next !== 'object') return {};
  if (coll === 'orders'){
    if (!cur || cur._deleted) return {};
    const c = Object.assign({}, cur); delete c._dev; delete c._deleted;
    if (staff){
      /* الفريق يغيّر حقول سير الطلب فقط. المبالغ والنقاط وصاحب الطلب لا تتغير من هنا */
      const o = pickFields(c, next, STAFF_ORDER);
      if (o.status === 'done' && c.status !== 'done') o.status = c.status; // التسليم يُسجَّل من «الشحنات» فقط، ليُحفظ معه التحصيل
      if (FLOW.concat('cancel').indexOf(o.status) < 0) o.status = c.status;
      o.depOk = !!o.depOk;
      ['cancelBy', 'carrierName', 'trk', 'trkSt'].forEach(k => { if (o[k] !== undefined && o[k] !== null) o[k] = String(o[k]).slice(0, 80); });
      if (o.fails !== undefined) o.fails = (Array.isArray(o.fails) ? o.fails : []).slice(0, 20).map(f => ({ r: String((f && f.r) || '').slice(0, 60), at: Number(f && f.at) || Date.now() }));
      const ts = Object.assign({}, c.ts), src = next.ts && typeof next.ts === 'object' ? next.ts : {};
      FLOW.concat('cancel').forEach(k => { if (Number(src[k]) > 0) ts[k] = Number(src[k]); });
      if (o.status !== c.status && !ts[o.status]) ts[o.status] = Date.now();
      o.ts = ts;
      return { write: o };
    }
    if (role === 'customer' && ((dev && cur._dev === dev) || (me && me.role === 'cust' && cur.uid === me.phone))){
      const o = Object.assign({}, c); let note = null;
      if (next.status === 'cancel' && (c.status === 'new' || c.status === 'dep') && !(c.dep && (c.depOk || c.shot))){ o.status = 'cancel'; o.cancelBy = 'me'; o.ts = Object.assign({}, c.ts, { cancel: Date.now() }); note = 'ألغى الزبون الطلب ' + c.no; }
      if ((c.status === 'dep' || c.status === 'new') && !c.depOk){
        if (typeof next.shot === 'string' && next.shot !== c.shot){ o.shot = next.shot; note = 'إشعار تحويل مرفوع للطلب ' + c.no + ' · بانتظار تأكيدك'; }
        if (typeof next.txn === 'string') o.txn = next.txn.replace(/\D/g, '').slice(0, 4);
      }
      if (c.status === 'done' && next.rating && !c.rating) o.rating = { stars: Math.max(1, Math.min(5, parseInt(next.rating.stars, 10) || 5)), text: String(next.rating.text || '').slice(0, 500) };
      return { write: o, notify: note };
    }
    return {};
  }
  if (coll === 'products'){
    if (!staff) return {};
    if (!/^u[\w]{3,40}$/.test(id)) return {};
    if (del) return { write: Object.assign({}, cur || next), deleted: true };
    const p = Object.assign({}, next, { id, custom: true });
    if (typeof p.n !== 'string' || p.n.trim().length < 2 || !(Number(p.p) > 0)) return {};
    if (RET_TYPES.indexOf(p.ret) < 0) p.ret = 'sealed';
    p.hid = !!p.hid; p.gone = !!p.gone;
    /* الجملة: سعر التصدير، وحدة البيع (سيرية، كرتونة، دزينة…) وعدد القطع فيها، وأقل كمية للطلب. لا سعر بالليرة */
    p.pe = Number(p.pe) > 0 ? Math.round(Number(p.pe) * 100) / 100 : 0;
    p.moq = Math.max(1, Math.min(99999, parseInt(p.moq, 10) || 1));
    p.upc = Math.max(0, Math.min(9999, parseInt(p.upc, 10) || 0));
    p.unit = String(p.unit || '').trim().slice(0, 30);
    p.ps = 0; p.os = 0;
    if (p.colors !== undefined && p.colors !== null) p.colors = (Array.isArray(p.colors) ? p.colors : []).slice(0, 12).filter(c => Array.isArray(c) && typeof c[0] === 'string' && c[0].trim()).map(c => [String(c[0]).trim().slice(0, 30), /^#[0-9a-fA-F]{3,8}$/.test(String(c[1] || '')) ? String(c[1]) : '#cccccc', typeof c[2] === 'string' ? c[2] : '']);
    if (p.colors && !p.colors.length) p.colors = null;
    if (x.sups && !x.sups[p.sup]) return {};
    return { write: p };
  }
  if (coll === 'returns'){
    /* الفريق يقرر الطلب (موافقة، رفض، تم) ويكتب ملاحظة. المبلغ والقطعة يبقيان كما حسبهما الخادم */
    if (!staff || !cur) return {};
    const c = Object.assign({}, cur); delete c._dev; delete c._deleted;
    const o = Object.assign({}, c);
    if (['new', 'ok', 'rej', 'done'].indexOf(next.st) > -1) o.st = next.st;
    if (typeof next.reply === 'string') o.reply = next.reply.slice(0, 300);
    if (o.st !== c.st) o.stAt = Date.now();
    return { write: o };
  }
  if (coll === 'reqs' || coll === 'fb' || coll === 'reviews' || coll === 'qa'){
    if (!staff || !cur) return {};
    const c = Object.assign({}, cur); delete c._dev; delete c._deleted;
    const o = Object.assign({}, c);
    Object.keys(next).forEach(k => { if (k !== 'no' && k !== 'at') o[k] = next[k]; });
    return { write: o };
  }
  if (coll === 'kv'){
    const c = Object.assign({}, cur || {}); delete c._dev; delete c._deleted;
    if (id === 'set'){
      if (role !== 'owner') return {};
      const o = Object.assign({}, c, next);
      o.rate = Number(o.rate) > 0 ? Number(o.rate) : c.rate;
      if (o.supComm !== undefined){ const m = {}; Object.keys(o.supComm && typeof o.supComm === 'object' ? o.supComm : {}).slice(0, 300).forEach(k => { const v = Number(o.supComm[k]); if (/^M\d{3}$/.test(k) && v >= 0 && v <= 90) m[k] = Math.round(v * 10) / 10; }); o.supComm = m; }
      if (o.catComm !== undefined){ const m = {}; Object.keys(o.catComm && typeof o.catComm === 'object' ? o.catComm : {}).slice(0, 100).forEach(k => { const v = Number(o.catComm[k]); if (/^[a-z]{2,12}$/.test(k) && o.catComm[k] !== '' && v >= 0 && v <= 90) m[k] = Math.round(v * 10) / 10; }); o.catComm = m; }
      if (o.depUsd !== undefined) o.depUsd = Number(o.depUsd) > 0 ? Number(o.depUsd) : 100;
      if (o.depPct !== undefined) o.depPct = Math.max(10, Math.min(100, Number(o.depPct) || 50));
      return { write: o };
    }
    if (id === 'supperm'){
      if (role !== 'owner') return {};
      const o = {}; Object.keys(next).slice(0, 200).forEach(k => { if (/^M\d{3}$/.test(k)) o[k] = next[k] === 'edit' ? 'edit' : 'view'; });
      return { write: o };
    }
    if (id === 'sups'){
      if (role !== 'owner') return {};
      const o = {}; Object.keys(next).slice(0, 200).forEach(k => { if (/^M\d{3}$/.test(k) && typeof next[k] === 'string') o[k] = next[k].slice(0, 60); });
      Object.keys(c).forEach(k => { if (!o[k] && Object.values(prods).some(p => p.sup === k)) o[k] = c[k]; });
      return Object.keys(o).length ? { write: o } : {};
    }
    if (id === 'contracts'){
      if (role !== 'owner') return {};
      return { write: { list: Array.isArray(next.list) ? next.list.filter(c => c && typeof c === 'object').slice(0, 500) : [] } };
    }
    if (id === 'stock' || id === 'ready'){
      if (!staff && role !== 'supplier') return {};
      if (role === 'supplier' && id === 'stock' && (x.perm || {})[me.sup] !== 'edit') return {};
      const o = Object.assign({}, c);
      const keys = new Set(Object.keys(c).concat(Object.keys(next)));
      keys.forEach(k => {
        if (role === 'supplier' && supOfKey(k, prods) !== me.sup) return;
        if (next[k] === undefined) delete o[k]; else o[k] = next[k];
      });
      return { write: o };
    }
    return {};
  }
  return {};
}

module.exports = { jPrice, priceFor, usdT, phoneOkAbroad, ABROAD, supHasComm, commOf, productFor, RET_TYPES, out, needsConfirm, areaId, areaDays, syp, FLOW, ROLES, AREAS, normPhone, defaultSettings, settingsFor, buildOrder, orderText, payRecText, orderFor, buildCreate, createText, countVotes, applyEdit };
