/* ===== إيبلا شوب · النسخة النهائية (واجهة الزبون) =====
   حساب الزبون على الخادم (تاريخ الميلاد، العناوين، طريقة الدفع)، النقاط ودعوة الأصدقاء،
   أجور الشحن في السلة والطلب، خصم شام كاش، التقييمات والأسئلة، التصفح بلا نهاية،
   الصفحات القانونية، دخول الفريق المخفي، وتعديل نصوص التطبيق من لوحة الإدارة. */
const APP_VER = '1.6.0';
const LOY_DEF = {on:true, refPts:25, minUsd:10, orderPts:5, blockPts:100, blockUsd:10, expDays:90};
const RET_PAYER = {'فيها عيب أو كسر':'sup', 'وصلني بالخطأ':'ebla'};
S.rev = S.rev || {}; S.qa = S.qa || []; S.supEdits = S.supEdits || []; S.sold = S.sold || {}; S.supperm = S.supperm || {}; S.draws = S.draws || {};
if (SERVER) document.documentElement.classList.add('tab', 'live');

/* ---------- الهوية والحساب ---------- */
function isCust(){ return !!(SERVER && S.me && S.me.role === 'cust'); }
function role(){ return S.me && S.me.role !== 'cust' ? S.me.role : 'customer'; }
function hasAcct(){ return SERVER ? isCust() : hasAcct0(); }
function custAuthed(){ return SERVER ? isCust() : custAuthed0(); }
function loy(){ return Object.assign({}, LOY_DEF, (S.set && S.set.loy) || {}); }
function syncProf(){
  if (!isCust()) return;
  const m = S.me, pr = S.prof = S.prof || {};
  pr.name = m.name; pr.phone = m.phone; pr.nick = m.nick; pr.email = m.email; pr.notif = m.notif; pr.tg = m.tg;
  const a = (m.addrs || []).find(function(x){ return x.id === m.defAddr; }) || (m.addrs || [])[0];
  if (a){ pr.area = a.area; pr.addr = a.addr; }
  S.auth = true; pr.acct = true;
}
function setMe(me){ setMe0(me); syncProf(); }
function extraAreas(){
  (Array.isArray(S.set.areas) ? S.set.areas : []).forEach(function(a){ if (a && a.id && a.n && !areaById(a.id)) AREAS.push({id:a.id, n:a.n, t:'hand'}); });
}
/* عقود الموردين محفوظة على الخادم: المالك يكتبها، والمورد يرى عقده فقط */
function applyContracts(list){
  API.ctSrv = JSON.stringify({list:list});
  if (role() !== 'owner'){ S.contracts = list; API.snap['kv|contracts'] = API.ctSrv; return; }
  const base = {}; try { (JSON.parse(API.snap['kv|contracts'] || '{"list":[]}').list || []).forEach(function(c){ base[c.no] = JSON.stringify(c); }); } catch (e) {}
  const sent = API.ctSent || null; API.ctSent = null;
  const loc = S.contracts = S.contracts || [];
  list.forEach(function(sc){
    const lc = loc.find(function(x){ return x.no === sc.no; });
    if (!lc){ loc.push(sc); return; }
    const j = JSON.stringify(lc);
    if (sent ? j === sent[sc.no] : (!base[sc.no] || j === base[sc.no])){ Object.keys(lc).forEach(function(k){ delete lc[k]; }); Object.assign(lc, sc); }
  });
  loc.sort(function(a, b){ return ((a.log && a.log[0] && a.log[0][0]) || 0) - ((b.log && b.log[0] && b.log[0][0]) || 0); });
  API.snap['kv|contracts'] = API.ctSrv;
}
function applyDocs(docs, full){
  const ch = applyDocs0(docs, full);
  let more = false;
  docs.forEach(function(d){
    if (d.coll === 'reviews'){ if (d.deleted || !d.data) delete S.rev[d.id]; else S.rev[d.id] = d.data; more = true; }
    else if (d.coll === 'qa' || d.coll === 'supedits'){
      const arr = d.coll === 'qa' ? S.qa : S.supEdits, i = arr.findIndex(function(x){ return x.no === d.id; });
      if (d.deleted || !d.data){ if (i > -1) arr.splice(i, 1); } else if (i > -1) arr[i] = d.data; else arr.unshift(d.data);
      more = true;
    } else if (d.coll === 'kv' && /^(sold|supperm|draws)$/.test(d.id)){ S[d.id] = d.data || {}; more = true; }
    else if (d.coll === 'kv' && d.id === 'contracts'){ applyContracts((d.data && d.data.list) || []); more = true; }
  });
  if (full && !docs.some(function(d){ return d.coll === 'reviews'; })) S.rev = {};
  if (applyNotes(docs, full)) more = true;
  extraAreas();
  return ch || more;
}

/* ---------- الشحن ---------- */
function curArea(){ const a = areaId((S.co && S.co.area) || (S.prof && S.prof.area) || ''); return a === ABROAD ? a : areaById(a) ? a : ''; }
/* أجور الشحن صارت حسب حجم الطرد وبسعر واحد لكل سوريا، فتُحسب حتى قبل اختيار المحافظة */
function shipBySize(){ return typeof EblaShip !== 'undefined' && ((S.set || {}).ship || {}).pkOff !== true; }
function shipFor(items, pay, sub, coupon){
  if (typeof EblaShip === 'undefined') return {fee:0, unknown:true};
  const area = curArea();
  if (!area && !shipBySize()) return {fee:0, unknown:true};
  return EblaShip.quote(items, S.set, {area:area, pay:pay || 'cod', rate:RATE, sub:sub, coupon:coupon || S.coupon || '', days:area && area !== ABROAD ? areaDays(area).join('-') : ''});
}
function shamDiscOf(base){
  const d = S.set.shamDisc || {};
  if (!d.on || !(Number(d.val) > 0)) return 0;
  if (d.to && new Date().toISOString().slice(0, 10) > d.to) return 0;
  if (base < syp(Number(d.min) || 0)) return 0;
  return Math.min(base, d.type === 'fix' ? syp(d.val) : Math.round(base * Number(d.val) / 100 / 10) * 10);
}
function shamDiscLabel(){ const d = S.set.shamDisc || {}; if (!d.on || !(Number(d.val) > 0)) return ''; return d.type === 'fix' ? 'خصم ' + moneyT(syp(d.val)) : 'خصم ' + d.val + '%'; }
function totals(){
  const t = totals0(), co = S.co || {}, pay = co.pay || (isCust() && S.me.pay) || 'cod';
  const base = Math.max(0, t.sub - t.off);
  const q = shipFor(S.cart.map(function(it){ return {p:PMAP[it.id], q:it.q}; }), pay, base, S.coupon);
  t.ship = q.unknown ? 0 : q.fee; t.shipQ = q;
  t.shamOff = pay === 'sham' ? shamDiscOf(base) : 0;
  t.ptsOff = 0; t.ptsUsed = 0;
  const L0 = loy();
  if (isCust() && co.usePts && L0.on){
    const unit = syp(L0.blockUsd), blocks = Math.min(Math.floor((S.me.pts || 0) / L0.blockPts), unit ? Math.floor((base - t.shamOff) / unit) : 0);
    if (blocks > 0){ t.ptsUsed = blocks * L0.blockPts; t.ptsOff = blocks * unit; }
  }
  t.total = Math.max(0, base - t.shamOff - t.ptsOff) + t.ship;
  t.dep = depositFor(t.total);
  return t;
}
function shipRow(t){
  const q = t.shipQ || {};
  if (q.unknown) return '<div><span>الشحن</span><span class="muted">تُحسب بعد اختيار المحافظة</span></div>';
  if (q.abroad) return '<div><span>الشحن خارج سوريا</span><span class="muted" style="font-weight:700">نتفق عليه عبر واتساب</span></div>';
  /* جدول الأجور لم يُدخل بعد لهذه المحافظة: لا نكتب «مجاني»، بل نؤكد الأجرة مع الزبون */
  if (q.tbd) return '<div><span>الشحن' + (q.days ? ' <small class="muted">(' + q.days.replace('-', '–') + ' أيام)</small>' : '') + '</span><span class="muted" style="font-weight:700">نؤكدها معك عند تأكيد الطلب</span></div>';
  return '<div><span>الشحن' + (q.days ? ' <small class="muted">(' + q.days.replace('-', '–') + ' أيام)</small>' : '') + '</span>' + (t.ship ? money(t.ship) : '<b style="color:var(--grn)">مجاني</b>') + '</div>';
}
function extraRows(t){
  return shipRow(t) + (t.shamOff ? '<div><span>خصم الدفع بشام كاش</span><span style="color:var(--grn)">' + money(t.shamOff) + '</span></div>' : '')
    + (t.ptsOff ? '<div><span>نقاطك (' + t.ptsUsed + ' نقطة)</span><span style="color:var(--grn)">' + money(t.ptsOff) + '</span></div>' : '');
}
function freeBar(t){
  const r = ((S.set.ship || {}).rules || []).find(function(x){ return x.t === 'min' && EblaShip.ruleOn(x, curArea()); });
  if (!r || t.shipQ.unknown) return '';
  const left = syp(r.v) - Math.max(0, t.sub - t.off);
  if (left <= 0) return '<p class="pnote" style="color:var(--grn)">' + ic('truck', 16) + 'طلبك وصل لحد الشحن المجاني</p>';
  const pct = Math.max(4, Math.min(100, Math.round((t.sub - t.off) / syp(r.v) * 100)));
  return '<div class="freebar card"><span>باقي ' + moneyT(left) + ' ليصير الشحن مجانيًا</span><i><b style="width:' + pct + '%"></b></i></div>';
}
function vCart1(){
  const out = vCart0();
  if (!S.cart.length) return out;
  const t = totals();
  out.html = out.html.replace('<div class="gt"><span>الإجمالي</span>', extraRows(t) + '<div class="gt"><span>الإجمالي</span>').replace('<div class="totals card">', freeBar(t) + '<div class="totals card">')
    .replace(/(<div class="totals card">[\s\S]*?<\/div><\/div>)/, function(m){ return m + '<p class="fxnote">' + ic('info', 15) + '<span>' + FX_NOTE + '</span></p>'; });
  return out;
}
function coState(){
  const co = coState0();
  if (!co._f && isCust()){ co._f = 1; co.pay = S.me.pay === 'sham' ? 'sham' : 'cod'; if (S.me.country && !co.area){ co.area = ABROAD; co.country = S.me.country; }
    if (!co.area){ co.area = S.prof.area || ''; co.addr = S.prof.addr || ''; } co.name = co.name || S.me.name; co.phone = co.phone || S.me.phone; }
  return co;
}
function vCheckout(){
  const co = coState(), out = vCheckout0(), t = totals();
  let h = out.html;
  if (isCust() && (S.me.addrs || []).length){
    const chips = S.me.addrs.map(function(a){ const on = co.area === areaId(a.area) && co.addr === a.addr; return '<button type="button" class="chip' + (on ? ' on' : '') + '" data-act="coAddrPick" data-id="' + esc(a.id) + '">' + ic('pin', 14) + esc(a.label) + ' · ' + esc((areaById(a.area) || {}).n || '') + '</button>'; }).join('');
    h = h.replace('<div class="fsec card" id="f-area"><h3>', '<div class="fsec card"><h3>' + ic('pin', 20) + 'عناويني المحفوظة</h3><div style="display:flex;flex-wrap:wrap;gap:8px">' + chips + '</div></div><div class="fsec card" id="f-area"><h3>');
  }
  if (SERVER && !isCust()){
    h = h.replace('<form id="coForm" novalidate>', '<form id="coForm" novalidate><p class="muted cologin">عندك حساب؟ <a href="#login" style="color:var(--pt);font-weight:800">سجّل الدخول</a> ليُستخدم عنوانك ونقاطك.</p>');
  }
  const lab = shamDiscLabel();
  if (lab) h = h.replace('<b>تحويل عبر شام كاش</b>', '<b>تحويل عبر شام كاش <span class="badge bd-grn">' + lab + '</span></b>');
  const L0 = loy();
  if (isCust() && L0.on && (S.me.pts || 0) >= L0.blockPts){
    const n = Math.floor(S.me.pts / L0.blockPts) * L0.blockPts;
    h = h.replace('<div class="totals card">', '<div class="fsec card"><label class="chk2" style="margin:0"><input type="checkbox" id="coPts"' + (co.usePts ? ' checked' : '') + '><span>استخدم نقاطي: لديك ' + S.me.pts + ' نقطة، تستطيع استخدام ' + n + ' نقطة = خصم ' + moneyT(syp(n / L0.blockPts * L0.blockUsd)) + ' من قيمة المنتجات</span></label></div><div class="totals card">');
  }
  h = h.replace('<div class="gt"><span>الإجمالي</span>', extraRows(t) + '<div class="gt"><span>الإجمالي</span>');
  h = h.replace('<button class="sr" type="submit">تأكيد</button>', '<p class="fxnote">' + ic('info', 15) + '<span>' + FX_NOTE_CO + '</span></p><button class="sr" type="submit">تأكيد</button>');
  out.html = h;
  return out;
}
function srvPlaceOrder(draft, done){
  const co = S.co || {};
  /* الطلب بلا كلمة سر: الزائر يطلب بالاسم والرقم والعنوان، والحساب اختياري بعد تأكيد الطلب */
  draft.usePts = co.usePts ? 999999 : 0;
  const btn = $('[data-act=placeOrder]'); if (btn){ btn.disabled = true; btn.dataset.lbl = btn.innerHTML; btn.innerHTML = 'جارٍ إرسال الطلب…'; }
  apiCall('POST', '/api/orders', draft).then(function(r){
    if (r.token){ API.tok = r.token; save(K + 'tok', r.token); }
    if (r.me) setMe(r.me);
    const o = fixOrder(r.order); o.mine = true;
    S.orders.unshift(o); API.snap['orders|' + o.no] = JSON.stringify(o);
    done(o); startPoll();
  }).catch(function(e){ toast(e.message); if (btn){ btn.disabled = false; btn.innerHTML = btn.dataset.lbl; } });
}

/* ---------- صفحة المنتج ---------- */
function revOf(pid){ return Object.keys(S.rev).map(function(k){ return S.rev[k]; }).filter(function(r){ return r.pid === pid && r.ok; }).sort(function(a, b){ return b.at - a.at; }); }
function stars(n, sz){ let s = ''; for (let i = 1; i <= 5; i++) s += '<i class="stx' + (i <= Math.round(n) ? ' on' : '') + '">★</i>'; return '<span class="stars" style="font-size:' + (sz || 14) + 'px" aria-label="' + n.toFixed(1) + ' من 5">' + s + '</span>'; }
function canReview(p){ return isCust() && myOrders().some(function(o){ return o.status === 'done' && o.items.some(function(it){ return it.id === p.id; }); }) && !S.rev[p.id + ':' + S.me.phone]; }
function shipLineP(p){
  const area = curArea(), q = shipFor([{p:p, q:1}], (isCust() && S.me.pay) || 'cod', pS(p), '');
  if (q.abroad) return '<span>الشحن خارج سوريا نتفق عليه معك عبر واتساب</span>';
  if (!area && !q.unknown && !q.tbd) return '<span>أجرة الشحن إلى كل سوريا: ' + (q.fee ? moneyT(q.fee) : '<b style="color:var(--grn)">مجاني</b>') + '</span>';
  if (q.unknown) return '<span>أجرة الشحن حسب محافظتك، وتظهر عند إتمام الطلب</span>';
  if (q.tbd) return '<span>الشحن إلى ' + esc((areaById(area) || {}).n || '') + '، ونؤكد الأجرة معك عند تأكيد الطلب</span>';
  const r = q.rule;
  return '<span>الشحن إلى ' + esc((areaById(area) || {}).n || '') + ': ' + (q.fee ? moneyT(q.fee) : '<b style="color:var(--grn)">مجاني' + (r && r.to ? ' حتى ' + fmtDate(new Date(r.to + 'T12:00:00').getTime()) : '') + '</b>') + '</span>';
}
function feedList(exclude, cat){
  const sold = S.sold || {};
  return PRODUCTS.filter(function(x){ return exclude.indexOf(x.id) < 0 && !oos(x.id); })
    .sort(function(a, b){ return (b.cat === cat) - (a.cat === cat) || ((sold[b.id] || [0, 0])[1] - (sold[a.id] || [0, 0])[1]); });
}
function feedHtml(list){ S.feed = {list:list, n:Math.min(12, list.length)}; return list.length ? '<div class="sec"><h3>مقترح لك</h3></div><div id="feedG">' + grid(list.slice(0, S.feed.n)) + '</div><div id="feedMore" style="height:40px"></div>' : ''; }
function feedWatch(){
  const s = $('#feedMore'); if (!s || !window.IntersectionObserver) return;
  const ob = new IntersectionObserver(function(en){
    if (!en[0].isIntersecting || !S.feed || S.feed.n >= S.feed.list.length) return;
    const g = $('#feedG .grid'); if (!g) return;
    const next = S.feed.list.slice(S.feed.n, S.feed.n + 10); S.feed.n += next.length;
    g.insertAdjacentHTML('beforeend', next.map(pcard).join(''));
    if (S.feed.n >= S.feed.list.length) ob.disconnect();
  }, {root:view, rootMargin:'400px'});
  ob.observe(s);
}
function vProduct1(p){
  const out = vProduct0(p), rv = revOf(p.id), sold = (S.sold || {})[p.id] || [0, 0];
  let h = out.html;
  const avg = rv.length ? rv.reduce(function(s, r){ return s + r.stars; }, 0) / rv.length : 0;
  const extra = (p.brand && p.showBrand ? '<div class="brandl">الماركة: <b>' + esc(p.brand) + '</b></div>' : '')
    + (rv.length ? '<button class="ratel" data-act="goRev">' + stars(avg) + '<b>' + avg.toFixed(1) + '</b><span>(' + rv.length + ' تقييم)</span></button>' : '')
    + (sold[0] >= 3 ? '<div class="soldl">' + ic('fire', 16) + 'انباع ' + sold[0] + ' قطعة خلال آخر 3 أيام</div>' : '');
  h = h.replace(/(<h1>[^]*?<\/h1>)/, '$1' + extra);
  h = h.replace('<b>يصلك خلال 2 إلى 4 أيام</b>' + etaText(), '<b>يصلك خلال 2 إلى 4 أيام</b>' + shipLineP(p));
  if (p.video) h = h.replace('<h3 class="h4">شارك المنتج</h3>', '<a class="btn sm line" style="margin:12px 16px 0" href="' + esc(p.video) + '" target="_blank" rel="noopener">' + ic('eye', 18) + 'شاهد فيديو المنتج</a><h3 class="h4">شارك المنتج</h3>');
  const qa = S.qa.filter(function(x){ return x.pid === p.id && x.a; });
  let sec = '<div class="sec" id="revSec"><h3>تقييمات الزبائن' + (rv.length ? ' (' + rv.length + ')' : '') + '</h3></div><div class="revs">'
    + (rv.length ? rv.slice(0, 6).map(function(r){ return '<div class="rv card"><div class="rh">' + stars(r.stars, 13) + '<b>' + esc(r.name || 'زبون') + '</b><small>' + fmtDate(r.at) + '</small></div>' + (r.text ? '<p data-noi18n>' + esc(r.text) + '</p>' : '') + (r.sz || r.h || r.wt ? '<small class="muted">' + [r.sz ? 'المقاس: ' + esc(r.sz) : '', r.h ? r.h + ' سم' : '', r.wt ? r.wt + ' كغ' : ''].filter(Boolean).join(' · ') + '</small>' : '') + '</div>'; }).join('') : '<p class="muted pad" style="font-size:14px">لا توجد تقييمات بعد.</p>')
    + (canReview(p) ? '<button class="btn sm line" style="margin:8px 16px 0" data-act="writeRev" data-id="' + p.id + '">' + ic('star', 18) + 'اكتب تقييمك</button>' : '') + '</div>'
    + '<div class="sec"><h3>أسئلة وأجوبة' + (qa.length ? ' (' + qa.length + ')' : '') + '</h3></div><div class="revs">'
    + qa.slice(0, 8).map(function(x){ return '<div class="rv card"><p><b>س:</b> <span data-noi18n>' + esc(x.q) + '</span></p><p style="margin-top:4px"><b style="color:var(--pt)">ج:</b> <span data-noi18n>' + esc(x.a) + '</span></p></div>'; }).join('')
    + '<form class="qaf" id="qaForm" data-id="' + p.id + '"><label class="sr" for="qaIn">سؤالك</label><input id="qaIn" type="text" maxlength="400" placeholder="اسأل عن هذا المنتج…"><button class="btn sm">اسأل</button></form></div>';
  const i = h.lastIndexOf('<div style="height:20px"></div>');
  h = h.slice(0, i) + sec + feedHtml(feedList([p.id], p.cat)) + h.slice(i);
  out.html = h;
  const af = out.after;
  out.after = function(){ if (af) af(); feedWatch(); };
  return out;
}
function vHome(){
  const out = vHome0();
  const i = out.html.lastIndexOf('<div style="height:20px"></div>');
  if (PRODUCTS.length > 4 && i > -1){ out.html = out.html.slice(0, i) + feedHtml(feedList([], '')) + out.html.slice(i); const af = out.after; out.after = function(){ if (af) af(); feedWatch(); }; }
  return out;
}
function sheetReview(p){
  openSheet('تقييم ' + esc(pN(p)), '<div class="fld"><label>تقييمك</label><div class="seg" id="rvStars">' + [1, 2, 3, 4, 5].map(function(n){ return '<button type="button" data-act="rvStar" data-v="' + n + '" class="' + (n === 5 ? 'on' : '') + '">' + n + '★</button>'; }).join('') + '</div></div>'
    + '<div class="fld"><label for="rvText">رأيك</label><textarea id="rvText" maxlength="600" placeholder="كيف وجدت المنتج؟"></textarea></div>'
    + (p.sizes ? '<div style="display:flex;gap:8px"><div class="fld" style="flex:1"><label for="rvSz">مقاسك</label><input id="rvSz" type="text" dir="ltr"></div><div class="fld" style="flex:1"><label for="rvH">طولك (سم)</label><input id="rvH" type="text" inputmode="numeric" dir="ltr"></div><div class="fld" style="flex:1"><label for="rvW">وزنك (كغ)</label><input id="rvW" type="text" inputmode="numeric" dir="ltr"></div></div>' : '')
    + (p.sizes ? '<div class="fld"><label>كيف وجدت المقاس؟</label><div class="seg" id="rvFit">' + [['small', 'صغير'], ['ok', 'مضبوط'], ['big', 'واسع']].map(function(x){ return '<button type="button" data-act="rvFit" data-v="' + x[0] + '">' + x[1] + '</button>'; }).join('') + '</div></div>' : '')
    + '<button class="btn" data-act="sendRev" data-id="' + p.id + '">أرسل التقييم</button><p class="muted" style="font-size:12.5px;margin-top:6px">يظهر التقييم بعد مراجعته.</p>');
  S.rvStars = 5; S.rvFit = '';
}

/* ---------- الطلب: الشحن والتتبع ---------- */
function vOrder1(no){
  const out = vOrder0(no), o = findOrder(no);
  if (!o || !SERVER) return out;
  const rows = (o.ship !== undefined ? '<div><span>الشحن</span>' + (o.ship ? money(o.ship) : o.shipTbd ? '<span class="muted" style="font-weight:700">نؤكدها معك</span>' : '<b style="color:var(--grn)">مجاني</b>') + '</div>' : '')
    + (o.shamOff ? '<div><span>خصم شام كاش</span><span style="color:var(--grn)">' + money(o.shamOff) + '</span></div>' : '')
    + (o.ptsOff ? '<div><span>نقاط (' + o.ptsUsed + ')</span><span style="color:var(--grn)">' + money(o.ptsOff) + '</span></div>' : '');
  if (rows) out.html = out.html.replace('<div class="gt"><span>الإجمالي</span>', rows + '<div class="gt"><span>الإجمالي</span>');

  return out;
}

/* ---------- حساب الزبون ---------- */
function vLogin(sign){
  if (!SERVER) return vLoginLocal(sign);
  if (isCust()) return vAccount();
  const ref = S.refIn || '';
  const h = tb(sign ? 'إنشاء حساب' : 'تسجيل الدخول', {sub:'حسابك محمي بكلمة سر'})
    + '<div class="lockbox" style="padding-top:8px">' + logo(64) + '<form class="fsec card" id="cuForm" style="width:100%;text-align:start" novalidate>'
    + (sign ? '<div class="fld"><label for="cuName">الاسم</label><input id="cuName" type="text" autocomplete="name"></div>' : '')
    + '<div class="fld"><label for="cuPhone">رقم الهاتف (واتساب)</label><input id="cuPhone" type="tel" dir="ltr" inputmode="tel" autocomplete="tel" placeholder="09xx xxx xxx" value="' + esc((S.prof || {}).phone || '') + '"></div>'
    + '<div class="fld"><label for="cuPw">كلمة السر' + (sign ? ' (6 أحرف على الأقل)' : '') + '</label><input id="cuPw" type="password" autocomplete="' + (sign ? 'new-password' : 'current-password') + '" dir="ltr"></div>'
    + (sign ? '<div class="fld"><label for="cuWhere">أين تقيم؟</label><select id="cuWhere"><option value="">داخل سوريا</option><option value="out">خارج سوريا</option></select></div>'
      + '<div class="fld" id="cuCountryF" hidden><label for="cuCountry">البلد</label><input id="cuCountry" type="text" autocomplete="country-name" placeholder="مثلًا: ألمانيا"><div class="hint">اكتب رقم هاتفك فوق مع رمز البلد، مثل ' + ltr('+49 151 234 5678') + '. طلبات خارج سوريا نتفق على شحنها ودفعها عبر واتساب.</div></div>' : '')
    + (sign ? '<div class="fld"><label for="cuDob">تاريخ ميلادك</label><input id="cuDob" type="date" dir="ltr" max="' + new Date().toISOString().slice(0, 10) + '"><div class="hint">اكتب تاريخ ميلادك الحقيقي، فكل شهر نجري سحبًا على هدية للزبائن الذين يوافق يوم ميلادهم هذا الشهر.</div></div>'
      + '<div class="fld"><label for="cuRef">رمز دعوة من صديق <small>(اختياري)</small></label><input id="cuRef" type="text" dir="ltr" maxlength="8" value="' + esc(ref) + '"></div>' : '')
    + '<p class="pinerr" id="cuErr" role="alert"></p>'
    + '<button type="button" class="btn" style="width:100%;margin-top:6px" data-act="' + (sign ? 'cuReg' : 'cuLogin') + '">' + (sign ? 'أنشئ حسابي' : 'دخول') + '</button>'
    + (sign ? '' : '<a class="btn ghost" style="width:100%;margin-top:6px" target="_blank" rel="noopener" href="' + waLink(S.set.waS, 'مرحبًا إيبلا شوب، نسيت كلمة سر حسابي. رقمي: ') + '">نسيت كلمة السر؟ راسلنا عبر واتساب</a>')
    + '</form><p class="muted" style="font-size:13.5px;margin-top:6px">' + (sign ? 'عندك حساب؟ <a href="#login" style="color:var(--pt);font-weight:800">سجّل الدخول</a>' : 'ليس لديك حساب؟ <a href="#signup" style="color:var(--pt);font-weight:800">أنشئ حسابًا</a> · أو يُنشأ مع أول طلب') + '</p></div>';
  return {html:h, bottom:nav('account')};
}
function vAccount1(){
  const out = vAccount0();
  if (!SERVER) return out;
  let h = out.html.replace(/<a class="hl" href="#login">[^]*?<\/a>/, '');
  if (!S.me || S.me.role === 'cust') h = h.replace(/<div class="menu card"><\/div>/, '');
  if (isCust()){
    const L0 = loy();
    h = h.replace('<a href="#history">', (L0.on ? '<a href="#points">' + ic('star', 22) + 'نقاطي ودعوة الأصدقاء<span class="v"><b>' + (S.me.pts || 0) + '</b> نقطة' + ic('chev', 16, 2.2) + '</span></a>' : '') + '<a href="#history">');
  }
  h = h.replace('<a href="#about">', '<a href="#privacy">' + ic('shield', 22) + 'الخصوصية والشروط<span class="v">' + ic('chev', 16, 2.2) + '</span></a><a href="#about">');
  h = h.replace(/data-x="logout"/g, 'data-act="cuLogout"');
  out.html = h;
  return out;
}
function vAcctSet(){
  if (!SERVER) return vAcctSetLocal();
  if (!isCust()) return vLogin(false);
  const m = S.me, ed = S.addrEd;
  const areas = AREAS.map(function(a){ return '<option value="' + a.id + '">' + a.n + '</option>'; }).join('');
  let h = tb('إعدادات الحساب', {})
    + '<div class="fsec card"><h3>' + ic('user', 20) + 'معلوماتي</h3>'
    + '<div class="fld"><label for="asName">الاسم</label><input id="asName" type="text" value="' + esc(m.name) + '"></div>'
    + '<div class="fld"><label for="asNick">الاسم المستعار <small>(اختياري)</small></label><input id="asNick" type="text" value="' + esc(m.nick || '') + '"></div>'
    + '<div class="fld"><label>رقم الهاتف</label><input type="tel" dir="ltr" value="' + esc(m.phone) + '" readonly><div class="hint">رقم الحساب لا يتغير.</div></div>'
    + '<div class="fld"><label>تاريخ الميلاد</label><input type="text" dir="ltr" value="' + esc(m.dob || '') + '" readonly><div class="hint">لتصحيحه تواصل مع خدمة العملاء.</div></div>'
    + '<div class="fld"><label for="asEmail">البريد الإلكتروني <small>(اختياري)</small></label><input id="asEmail" type="email" dir="ltr" value="' + esc(m.email || '') + '"></div>'
    + '<div class="fld"><label>طريقة الدفع المفضلة</label><div class="seg">' + [['cod', 'عند الاستلام'], ['sham', 'شام كاش']].map(function(o){ return '<button type="button" class="' + ((m.pay || 'cod') === o[0] ? 'on' : '') + '" data-act="asPay" data-v="' + o[0] + '">' + o[1] + '</button>'; }).join('') + '</div></div>'
    + '<p class="muted" style="font-size:13px;margin:2px 0 12px">' + ic('bell', 16) + ' الإشعارات تصلك داخل التطبيق في صفحة «الإشعارات»، ونتواصل معك عبر واتساب عند الحاجة.</p>'
    + '<button class="btn sm" data-act="asSave">' + ic('check', 18, 2.4) + 'حفظ</button></div>'
    + '<div class="fsec card"><h3>' + ic('pin', 20) + 'عناويني</h3>'
    + (m.addrs || []).map(function(a){ return '<div class="teamrow"><span><b>' + esc(a.label) + (a.id === m.defAddr ? ' <span class="badge bd-acc">الافتراضي</span>' : '') + '</b><small>' + esc((areaById(a.area) || {}).n || '') + ' · ' + esc(a.addr) + '</small></span>' + (a.id !== m.defAddr ? '<button class="btn sm line" data-act="addrDef" data-id="' + esc(a.id) + '">افتراضي</button>' : '') + '<button class="ib" data-act="addrDel" data-id="' + esc(a.id) + '" aria-label="حذف">' + ic('trash', 18) + '</button></div>'; }).join('')
    + (ed ? '<div class="teamadd"><div class="fld"><label for="adLabel">الاسم</label><input id="adLabel" type="text" placeholder="البيت، العمل، بيت الأهل…"></div><div class="fld"><label for="adArea">المنطقة</label><select id="adArea">' + areas + '</select></div><div class="fld"><label for="adAddr">العنوان بالتفصيل</label><input id="adAddr" type="text"></div><button class="btn sm" data-act="addrSave">احفظ العنوان</button></div>'
      : '<button class="btn sm line" data-act="addrNew">' + ic('plus', 18, 2.6) + 'أضف عنوانًا</button>') + '</div>'
    + '<div class="fsec card"><h3>' + ic('lock', 20) + 'كلمة السر</h3><div class="fld"><label for="pwOld">الحالية</label><input id="pwOld" type="password" dir="ltr" autocomplete="current-password"></div><div class="fld"><label for="pwNew">الجديدة (6 أحرف على الأقل)</label><input id="pwNew" type="password" dir="ltr" autocomplete="new-password"></div><button class="btn sm" data-act="srvPass">غيّر كلمة السر</button></div>'
    + '<div class="pad"><button class="btn line" style="width:100%" data-act="cuLogout">' + ic('logout', 20) + 'تسجيل الخروج</button></div>'
    + '<div class="pad"><button class="btn ghost" style="width:100%;color:var(--red)" data-act="cuDelAsk">' + ic('trash', 20) + 'حذف حسابي نهائيًا</button></div><div style="height:20px"></div>';
  return {html:h, bottom:nav('account')};
}
function vPoints(){
  if (!isCust()) return vLogin(false);
  const m = S.me, L0 = loy(), link = location.origin + '/#signup-' + m.refCode;
  const why = {order:'عملية شراء', ref:'دعوة صديق', back:'إعادة نقاط طلب ملغى', use:'استخدام في طلب', adj:'تعديل من الإدارة'};
  const h = tb('نقاطي', {})
    + '<div class="ptsbox card"><b>' + (m.pts || 0) + '</b><span>نقطة</span><small>كل ' + L0.blockPts + ' نقطة = ' + moneyT(syp(L0.blockUsd)) + ' تخصمها من طلبك</small>' + (m.soon ? '<small style="color:var(--red)">' + m.soon + ' نقطة تنتهي خلال أسبوع</small>' : '') + '</div>'
    + '<div class="fsec card"><p style="font-size:15px;font-weight:800">كل عملية شراء فوق ' + L0.minUsd + ' دولار اكسب ' + L0.orderPts + ' نقاط</p></div>'
    + '<div class="fsec card"><h3>' + ic('users', 20) + 'ادعُ أصدقاءك</h3><p style="font-size:14.5px">اكسب ' + L0.refPts + ' نقطة عن كل صديق يسجّل برمزك ويستلم أول طلب.</p>'
    + '<div class="refc"><span>رمزك</span><b dir="ltr">' + esc(m.refCode) + '</b></div>'
    + '<a class="btn wa" style="margin-top:10px" target="_blank" rel="noopener" href="https://wa.me/?text=' + encodeURIComponent('جرّب إيبلا شوب، كل قطعة مفحوصة ومختومة وتوصل لباب الدار. سجّل من هذا الرابط: ' + link) + '">' + ic('wa', 20) + 'شارك الدعوة عبر واتساب</a></div>'
    + '<div class="fsec card"><h3>' + ic('archive', 20) + 'آخر الحركات</h3>' + ((m.log || []).length ? (m.log || []).slice().reverse().map(function(e){ return '<div class="ptsl"><span>' + (why[e.why] || e.why) + (e.ref ? ' · ' + esc(e.ref) : '') + '<small>' + fmtDate(e.at) + '</small></span><b style="color:' + (e.n > 0 ? 'var(--grn)' : 'var(--red)') + '" dir="ltr">' + (e.n > 0 ? '+' : '') + e.n + '</b></div>'; }).join('') : '<p class="muted" style="font-size:14px">لا توجد حركات بعد.</p>') + '</div><div style="height:20px"></div>';
  return {html:h, bottom:nav('account')};
}

/* ---------- صفحات قانونية ---------- */
function vLegal(){
  const L0 = loy();
  const sec = function(t, body){ return '<div class="fsec card"><h3>' + t + '</h3>' + body + '</div>'; };
  const p = function(t){ return '<p data-noi18n dir="rtl" style="font-size:14.5px;margin-top:6px">' + t + '</p>'; };
  const h = tb('الخصوصية والشروط', {sub:'آخر تحديث: كانون الأول 2026'})
    + (LANG === 'en' ? '<p class="muted" data-noi18n dir="ltr" style="font-size:13.5px;margin:0 16px 4px">These terms are published in Arabic, which is the binding version. Message us on WhatsApp if you need help understanding them.</p>' : '')
    + sec('سياسة الخصوصية', p('نجمع ما تعطينا إياه فقط: الاسم ورقم الهاتف وتاريخ الميلاد والعناوين وطريقة الدفع المفضلة، لنوصل طلباتك ونتواصل معك ونجري سحب يوم الميلاد.') + p('لا نبيع بياناتك ولا نشاركها، إلا مع شركة الشحن التي توصل طلبك وبقدر ما يلزم: الاسم والرقم والعنوان.') + p('لا نحفظ أرقام البطاقات المصرفية. صور إشعارات شام كاش تُحفظ لتأكيد الدفع فقط.') + p('تستطيع حذف حسابك وبياناتك من «إعدادات الحساب» في أي وقت، ونحتفظ فقط بسجلات الطلبات التي يلزمنا القانون بحفظها.'))
    + sec('شروط الاستخدام', p('الأسعار بالليرة السورية الجديدة وتُحسب من سعر صرف يحدده إيبلا شوب. أجرة الشحن تظهر قبل تأكيد الطلب.') + p('الدفع عند الاستلام في كل سوريا، ولا يُطلب عربون ولا أي دفع مسبق. الطلب الذي يزيد على ' + moneyT(syp(bigUsd())) + ' نؤكده مع الزبون على واتساب قبل تجهيزه.') + p('من يختار التحويل الكامل عبر شام كاش لا يُلغى طلبه بعد التحويل، إلا إذا ألغاه إيبلا شوب فيُعاد المبلغ كاملًا.') + p('نوصل إلى كل المحافظات عبر شركة شحن: خلال 2 إلى 4 أيام، والمنطقة الشرقية (دير الزور والرقة والحسكة) من 4 إلى 6 أيام.') + p('الكفالة كفالة المورد كما هي مكتوبة في صفحة المنتج.'))
    + sec('الإرجاع والاستبدال', p('الاستبدال خلال 3 أيام من التسليم حسب شروط كل منتج. إرجاع المبلغ يكون فقط إذا كان المنتج معيبًا أو مختلفًا عن الوصف أو وصل بالخطأ، وأجرة الشحن حينها على إيبلا شوب أو المورد. وإذا كانت القطعة سليمة والمقاس غير مناسب أو لم تعجب الزبون، فتُستبدل ولا يُعاد مبلغها، وأجرة شحن التبديل على الزبون.'))
    + (L0.on ? sec('النقاط', p('كل عملية شراء فوق ' + L0.minUsd + ' دولار تكسب ' + L0.orderPts + ' نقاط بعد انتهاء مهلة الإرجاع، ودعوة صديق تكسب ' + L0.refPts + ' نقطة عند اكتمال أول طلب له. كل ' + L0.blockPts + ' نقطة = ' + L0.blockUsd + ' دولار على قيمة المنتجات فقط، والنقاط صالحة ' + Math.round(L0.expDays / 30) + ' أشهر.') + p('يشارك في سحب يوم الميلاد الشهري من له طلب مكتمل واحد على الأقل.')) : '')
    + sec('تواصل معنا', p('واتساب: <span dir="ltr">' + esc(S.set.waS || '') + '</span> · eblashop.sy@gmail.com'))
    + '<div style="height:20px"></div>';
  return {html:h, bottom:nav('account')};
}
function vAbout(){
  const out = vAbout0();
  const i = out.html.lastIndexOf('</div>');
  out.html = out.html + '<p class="ver" data-act="ver7" style="text-align:center;color:var(--mu);font-size:12.5px;margin:14px 0 24px">إيبلا شوب · الإصدار ' + APP_VER + '</p>';
  return out;
}
function vTeam(){ const o = vTeamLogin(S.loginTo || ''); o.html = o.html.replace('<p class="muted" style="text-align:center;font-size:12.5px;margin:10px 16px">هذه الصفحة لفريق إيبلا شوب. الزبون يدخل من «حسابي».</p>', ''); return o; }

/* ---------- التوجيه ---------- */
function resolve(h){
  if (SERVER){
    const m = /^signup-([A-Za-z0-9]{4,8})$/.exec(h);
    if (m){ S.refIn = m[1].toUpperCase(); return vLogin(true); }
    if (h === 'team' || /^login-invite/.test(h)) return vTeam();
    if (h === 'login') return vLogin(false);
    if (h === 'signup') return vLogin(true);
    if (zoneOf(h) && (!S.me || isCust())){ S.loginTo = h; return vTeam(); }
    if (h === 'points') return vPoints();
    if (h === 'notes') return vNotes();
    if (h === 'admin-audit') return vAAudit();
    if (h === 'privacy' || h === 'terms') return vLegal();
    if (h === 'admin-custs' && typeof vACusts === 'function') return allowedRoute('admin-orders') ? vACusts() : vDenied();
  }
  if (h === 'privacy' || h === 'terms') return vLegal();
  return resolve0(h);
}

/* ---------- نصوص يعدّلها المدير ---------- */
let _txt = null, _txtKey = '';
function txtPairs(){
  const raw = String((S.set && S.set.txt) || '');
  if (raw === _txtKey) return _txt;
  _txtKey = raw;
  _txt = raw.split('\n').map(function(l){ const i = l.indexOf('=>'); return i > 0 ? [l.slice(0, i).trim(), l.slice(i + 2).trim()] : null; }).filter(function(x){ return x && x[0]; }).sort(function(a, b){ return b[0].length - a[0].length; });
  return _txt;
}
function txtFix(root){
  const P = txtPairs(); if (!P || !P.length || LANG === 'en' || !root) return;
  const fix = function(n){ let v = n.nodeValue, c = v; P.forEach(function(p){ if (c.indexOf(p[0]) > -1) c = c.split(p[0]).join(p[1]); }); if (c !== v) n.nodeValue = c; };
  if (root.nodeType === 3){ fix(root); return; }
  if (root.nodeType !== 1 || root.closest && root.closest('[data-noi18n],textarea,input,[contenteditable]')) return;
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {acceptNode:function(n){ const p = n.parentElement; return p && p.closest('[data-noi18n],textarea,script,style') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT; }});
  let n; while ((n = w.nextNode())) fix(n);
}
new MutationObserver(function(ms){ if (!txtPairs() || !_txt.length) return; ms.forEach(function(m){ if (m.type === 'characterData') txtFix(m.target); else m.addedNodes.forEach(txtFix); }); }).observe(document.body, {childList:true, subtree:true, characterData:true});

/* ---------- الأحداث ---------- */
function custSave(body, msg){ return apiCall('POST', '/api/cust/update', body).then(function(r){ setMe(r.me); save2(); refresh(); if (msg) toast(msg); }).catch(function(e){ toast(e.message); }); }
let ver7 = {n:0, t:0};
screenEl.addEventListener('click', function(e){
  const t = e.target.closest('[data-act]'); if (!t || !screenEl.contains(t)) return;
  const a = t.dataset.act, val = function(id){ return (($('#' + id) || {}).value || '').trim(); };
  if (a === 'ver7'){ const now = Date.now(); ver7.n = now - ver7.t < 1500 ? ver7.n + 1 : 1; ver7.t = now; if (ver7.n >= 7){ ver7.n = 0; go('team'); } return; }
  if (!SERVER) return;
  if (a === 'cuReg' || a === 'cuLogin'){
    const err = $('#cuErr'), body = {phone:val('cuPhone'), pass:($('#cuPw') || {}).value || ''};
    if (a === 'cuReg'){ body.name = val('cuName'); body.shop = val('cuShop'); body.act = val('cuAct'); body.city = val('cuCity'); if (val('cuWhere') === 'out'){ body.country = val('cuCountry'); body.area = ABROAD; if (body.country.length < 2){ const er = $('#cuErr'); if (er) er.textContent = 'اكتب اسم البلد'; return; } } }
    t.disabled = true;
    apiCall('POST', a === 'cuReg' ? '/api/cust/register' : '/api/login', body).then(function(r){
      API.tok = r.token; save(K + 'tok', r.token); setMe(r.me);
      toast('أهلًا ' + r.me.name);
      return boot().then(function(){ go(r.me.role === 'cust' ? (S.cart.length ? 'cart' : 'account') : homeFor(r.me)); });
    }).catch(function(e2){ if (err) err.textContent = e2.message; t.disabled = false; });
    return;
  }
  if (a === 'cuLogout'){ apiCall('POST', '/api/logout').catch(function(){}).then(function(){ S.auth = false; S.prof = {}; logoutLocal(); }); return; }
  if (a === 'asPay' || a === 'asNotif'){ custSave(a === 'asPay' ? {pay:t.dataset.v} : {notif:t.dataset.v}); return; }
  if (a === 'asSave'){ custSave({name:val('asName'), nick:val('asNick'), email:val('asEmail')}, 'حُفظت معلوماتك'); return; }
  if (a === 'addrNew'){ S.addrEd = true; refresh(); return; }
  if (a === 'addrSave'){
    const ad = {id:'a' + Date.now().toString(36).slice(-5), label:val('adLabel') || 'عنوان', area:val('adArea'), addr:val('adAddr')};
    if (ad.addr.length < 6){ toast('اكتب العنوان مع أقرب معلم'); return; }
    S.addrEd = false; const list = (S.me.addrs || []).concat([ad]);
    custSave({addrs:list, defAddr:S.me.defAddr || ad.id}, 'حُفظ العنوان'); return;
  }
  if (a === 'addrDel'){ custSave({addrs:(S.me.addrs || []).filter(function(x){ return x.id !== t.dataset.id; })}); return; }
  if (a === 'addrDef'){ custSave({defAddr:t.dataset.id}, 'صار العنوان الافتراضي'); return; }
  if (a === 'coAddrPick'){ const ad = (S.me.addrs || []).find(function(x){ return x.id === t.dataset.id; }); if (ad){ saveDraft(); S.co.area = ad.area; S.co.addr = ad.addr; refresh(); } return; }
  if (a === 'cuDelAsk'){ openSheet('حذف الحساب', '<p style="font-size:14.5px">سيُحذف حسابك وعناوينك ونقاطك نهائيًا، ولا يمكن التراجع. اكتب كلمة السر للتأكيد.</p><div class="fld" style="margin-top:10px"><label for="delPw">كلمة السر</label><input id="delPw" type="password" dir="ltr"></div><button class="btn" style="background:var(--red)" data-act="cuDelDo">احذف حسابي نهائيًا</button>'); return; }
  if (a === 'goRev'){ const r = $('#revSec'); if (r) r.scrollIntoView({behavior:'smooth'}); return; }
  if (a === 'writeRev'){ const p = PMAP[t.dataset.id]; if (p) sheetReview(p); return; }
  if (a === 'qaSend') return;
}, false);
layer.addEventListener('click', function(e){
  const t = e.target.closest('[data-act]'); if (!t) return;
  const a = t.dataset.act, val = function(id){ return (($('#' + id) || {}).value || '').trim(); };
  if (a === 'cuDelDo'){ apiCall('POST', '/api/cust/delete', {pass:($('#delPw') || {}).value || ''}).then(function(){ closeSheet(true); toast('حُذف حسابك'); S.prof = {}; S.auth = false; logoutLocal(); }).catch(function(e2){ toast(e2.message); }); return; }
  if (a === 'rvFit'){ S.rvFit = S.rvFit === t.dataset.v ? '' : t.dataset.v; $$('#rvFit button').forEach(function(b){ b.classList.toggle('on', b.dataset.v === S.rvFit); }); return; }
  if (a === 'rvStar'){ S.rvStars = Number(t.dataset.v); $$('#rvStars button').forEach(function(b){ b.classList.toggle('on', b === t); }); return; }
  if (a === 'sendRev'){
    t.disabled = true;
    apiCall('POST', '/api/review', {pid:t.dataset.id, stars:S.rvStars || 5, text:val('rvText'), sz:val('rvSz'), h:val('rvH'), wt:val('rvW'), fit:S.rvFit || ''}).then(function(){ closeSheet(true); toast('شكرًا! يظهر تقييمك بعد مراجعته'); S.rev[t.dataset.id + ':' + S.me.phone] = {pid:t.dataset.id, ok:false}; refresh(); }).catch(function(e2){ toast(e2.message); t.disabled = false; });
  }
});
screenEl.addEventListener('submit', function(e){
  if (e.target.id !== 'qaForm') return;
  e.preventDefault();
  const i = $('#qaIn'), q = (i.value || '').trim(); if (q.length < 4){ toast('اكتب سؤالك'); return; }
  apiCall('POST', '/api/qa', {pid:e.target.dataset.id, q:q}).then(function(){ i.value = ''; toast('وصلنا سؤالك، يظهر الجواب هنا بعد الرد'); }).catch(function(e2){ toast(e2.message); });
}, true);
screenEl.addEventListener('change', function(e){
  const t = e.target;
  if (t.id === 'coPts'){ saveDraft(); S.co.usePts = t.checked; refresh(); }
  if (t.id === 'coDob'){ if (S.co) S.co.dob = t.value; const f = $('#f-dobf'); if (f) f.classList.remove('bad'); }
  if (t.id === 'coRef' && S.co) S.co.ref = t.value.trim();
});

/* ---------- فلترة المنتجات (مقاس، لون، ماركة، سعر) ---------- */
function fltCount(){ const f = S.flt || {}; return ['sz', 'clr', 'br', 'min', 'max'].filter(function(k){ return f[k]; }).length; }
function sortItems(items, s){
  S._fItems = items;
  const f = S.flt || {};
  const a = items.filter(function(p){
    return (!f.sz || (p.sizes || []).indexOf(f.sz) > -1) && (!f.clr || (p.colors || []).some(function(c){ return c[0] === f.clr; }))
      && (!f.br || p.brand === f.br) && (!f.min || pS(p) >= f.min) && (!f.max || pS(p) <= f.max);
  });
  return sortItems0(a, s);
}
function vList(kind, cid){
  const key = kind + (cid || '');
  if (S._fKey !== key){ S._fKey = key; S.flt = {}; }
  const out = vList0(kind, cid), n = fltCount();
  out.html = out.html.replace(ic('sort', 18) + 'ترتيب</button>', ic('sort', 18) + 'ترتيب</button><button class="chip' + (n ? ' on' : '') + '" data-act="fltOpen">' + ic('filter', 18) + 'فلترة' + (n ? ' (' + n + ')' : '') + '</button>');
  return out;
}
function sheetFilter(){
  const items = S._fItems || [], f = S.flt = S.flt || {};
  const uniq = function(arr){ return arr.filter(function(x, i){ return x && arr.indexOf(x) === i; }); };
  const sz = uniq([].concat.apply([], items.map(function(p){ return p.sizes || []; })));
  const clr = uniq([].concat.apply([], items.map(function(p){ return (p.colors || []).map(function(c){ return c[0]; }); })));
  const br = uniq(items.map(function(p){ return p.showBrand ? p.brand : ''; }));
  const chips = function(k, list){ return list.length ? '<div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:12px">' + list.map(function(v){ return '<button type="button" class="chip' + (f[k] === v ? ' on' : '') + '" data-act="fltPick" data-k="' + k + '" data-v="' + esc(v) + '">' + esc(v) + '</button>'; }).join('') + '</div>' : ''; };
  openSheet('فلترة', (sz.length ? '<b>المقاس</b>' + chips('sz', sz) : '') + (clr.length ? '<b>اللون</b>' + chips('clr', clr) : '') + (br.length ? '<b>الماركة</b>' + chips('br', br) : '')
    + '<b>السعر (ل.س)</b><div style="display:flex;gap:8px;margin:6px 0 12px"><input id="fMin" type="text" inputmode="numeric" dir="ltr" placeholder="من" value="' + (f.min || '') + '"><input id="fMax" type="text" inputmode="numeric" dir="ltr" placeholder="إلى" value="' + (f.max || '') + '"></div>'
    + '<div style="display:flex;gap:8px"><button class="btn" data-act="fltApply">اعرض النتائج</button><button class="btn line" data-act="fltReset">مسح</button></div>');
}
screenEl.addEventListener('click', function(e){ const t = e.target.closest('[data-act=fltOpen]'); if (t) sheetFilter(); });
layer.addEventListener('click', function(e){
  const t = e.target.closest('[data-act]'); if (!t) return;
  const a = t.dataset.act, f = S.flt = S.flt || {};
  if (a === 'fltPick'){ f[t.dataset.k] = f[t.dataset.k] === t.dataset.v ? '' : t.dataset.v; $$('[data-act=fltPick][data-k="' + t.dataset.k + '"]').forEach(function(b){ b.classList.toggle('on', f[t.dataset.k] === b.dataset.v); }); return; }
  if (a === 'fltApply'){ f.min = Number(String(($('#fMin') || {}).value || '').replace(/\D/g, '')) || 0; f.max = Number(String(($('#fMax') || {}).value || '').replace(/\D/g, '')) || 0; closeSheet(true); refresh(true); return; }
  if (a === 'fltReset'){ S.flt = {}; closeSheet(true); refresh(true); }
});

/* ---------- الإرجاع: من يدفع أجرة الشحن ---------- */
function vReturns(){
  const out = vReturns0(), R = S.ret || {};
  if (R.reason){
    const who = RET_PAYER[R.reason] || 'cust', fee = Number(S.set.retFeeUsd) || 0;
    const note = who === 'cust' ? 'القطعة السليمة تُستبدل ولا يُعاد مبلغها، وأجرة شحن التبديل عليك.' : 'أجرة الشحن على إيبلا شوب، ولك أن تختار الاستبدال أو إرجاع المبلغ.';
    out.html = out.html.replace('<div class="err">اختر السبب</div>', '<div class="err">اختر السبب</div><p class="hint2" style="margin-top:10px">' + ic('truck', 16) + '<span>' + note + '</span></p>');
  }
  return out;
}
